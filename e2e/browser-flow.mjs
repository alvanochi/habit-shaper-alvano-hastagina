#!/usr/bin/env node
/**
 * Browser end-to-end check of the main user journey against a running stack.
 * No test framework: it drives a local Chrome / Edge / Chromium over the DevTools protocol using
 * Node's built-in WebSocket (Node 22+).
 *
 *   docker compose up -d            # or the API + Vite dev server
 *   npm run test:e2e                 # defaults to http://localhost:8080
 *   node e2e/browser-flow.mjs --base http://localhost:5173 --shots ./e2e-shots
 *
 * Set BROWSER=/path/to/chrome when the browser is not in a standard location.
 */
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const arg = (name, fallback) => {
  const index = process.argv.indexOf(`--${name}`)
  return index === -1 ? fallback : process.argv[index + 1]
}
const base = arg('base', 'http://localhost:8080').replace(/\/$/, '')
const shotDir = arg('shots', undefined)
if (shotDir) mkdirSync(shotDir, { recursive: true })

const CANDIDATES = [
  process.env.BROWSER,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/usr/bin/microsoft-edge',
].filter(Boolean)
const executable = CANDIDATES.find((path) => existsSync(path))
if (!executable) {
  console.error('No Chrome, Edge or Chromium found. Set BROWSER=/path/to/browser.')
  process.exit(2)
}

// Fresh profile per run: no cookies or cache from earlier runs. Port 0 lets the browser pick one.
const profile = mkdtempSync(join(tmpdir(), 'habit-shaper-e2e-'))
const browser = spawn(
  executable,
  [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--remote-debugging-port=0',
    `--user-data-dir=${profile}`,
    'about:blank',
  ],
  { stdio: 'ignore' },
)
const portFile = join(profile, 'DevToolsActivePort')
for (let i = 0; i < 100 && !existsSync(portFile); i += 1)
  await new Promise((r) => setTimeout(r, 100))
const port = readFileSync(portFile, 'utf8').split('\n')[0]

const version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json()
const ws = new WebSocket(version.webSocketDebuggerUrl)
await new Promise((r) => ws.addEventListener('open', r, { once: true }))
let nextId = 1
const pending = new Map()
ws.addEventListener('message', (e) => {
  const msg = JSON.parse(e.data)
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg)
    pending.delete(msg.id)
  }
})
const send = (method, params = {}, sessionId) =>
  new Promise((resolve) => {
    const id = nextId++
    pending.set(id, resolve)
    ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }))
  })

const { result: target } = await send('Target.createTarget', { url: 'about:blank' })
const sid = (await send('Target.attachToTarget', { targetId: target.targetId, flatten: true }))
  .result.sessionId
await send(
  'Emulation.setDeviceMetricsOverride',
  { width: 1200, height: 900, deviceScaleFactor: 1, mobile: false },
  sid,
)
await send('Page.enable', {}, sid)
// A fresh headless profile on Windows intermittently fails disk-cache reads (ERR_CACHE_READ_FAILURE).
await send('Network.enable', {}, sid)
await send('Network.setCacheDisabled', { cacheDisabled: true }, sid)
// Start every run logged out, whatever the profile remembers.
await send('Network.clearBrowserCookies', {}, sid)

// Helpers available in every page load. React needs the native value setter + real events.
const HELPERS = `window.t = {
  sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
  // innerText applies text-transform and breaks lines around grid items: normalise both.
  pageText: () => document.body.innerText.replace(/\\s+/g, ' ').toLowerCase(),
  field(label) {
    const l = [...document.querySelectorAll('label')].find((x) => x.textContent.trim() === label)
    if (!l) throw new Error('no field ' + label)
    return document.getElementById(l.htmlFor)
  },
  set(label, value) {
    const el = this.field(label)
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value)
    el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }))
    el.dispatchEvent(new FocusEvent('focusout', { bubbles: true }))
  },
  click(text) {
    const el = [...document.querySelectorAll('button, a')].find((x) => x.textContent.trim().toLowerCase() === text.toLowerCase() && !x.disabled)
    if (!el) throw new Error('no enabled button/link "' + text + '"')
    el.click()
  },
  async wait(text, ms = 6000) {
    const end = Date.now() + ms
    while (Date.now() < end) { if (this.pageText().includes(text.toLowerCase())) return; await this.sleep(100) }
    throw new Error('timed out waiting for "' + text + '" on ' + location.pathname)
  },
  async dialog(title, ms = 6000) {
    const end = Date.now() + ms
    while (Date.now() < end) {
      const d = document.querySelector('[role=dialog]')
      if (d && d.textContent.toLowerCase().includes(title.toLowerCase())) return
      await this.sleep(100)
    }
    throw new Error('dialog "' + title + '" did not open')
  },
  async noDialog(ms = 6000) {
    const end = Date.now() + ms
    while (Date.now() < end) { if (!document.querySelector('[role=dialog]')) return; await this.sleep(100) }
    throw new Error('dialog still open: ' + document.querySelector('[role=dialog]').innerText.slice(0, 200))
  },
  async waitGone(text, ms = 6000) {
    const end = Date.now() + ms
    while (Date.now() < end) { if (!this.pageText().includes(text.toLowerCase())) return; await this.sleep(100) }
    throw new Error('still showing "' + text + '"')
  },
}`
await send('Page.addScriptToEvaluateOnNewDocument', { source: HELPERS }, sid)

const run = async (expression) => {
  const { result } = await send(
    'Runtime.evaluate',
    { expression: `(async () => { ${expression} })()`, awaitPromise: true, returnByValue: true },
    sid,
  )
  if (result.exceptionDetails)
    throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text)
  return result.result.value
}
const goto = async (path) => {
  await send('Page.navigate', { url: base + path }, sid)
  // Wait until React has rendered (a cold Vite dev server can take several seconds) and routing settled.
  const end = Date.now() + 20000
  while (Date.now() < end) {
    const { result } = await send(
      'Runtime.evaluate',
      { expression: "document.querySelector('#root')?.children.length > 0", returnByValue: true },
      sid,
    )
    if (result.result?.value) break
    await new Promise((r) => setTimeout(r, 200))
  }
  await new Promise((r) => setTimeout(r, 600))
}
const shot = async (name) => {
  if (!shotDir) return
  const { result } = await send(
    'Page.captureScreenshot',
    { format: 'png', captureBeyondViewport: true },
    sid,
  )
  writeFileSync(join(shotDir, name + '.png'), Buffer.from(result.data, 'base64'))
}
const path = () => run('return location.pathname + location.search')
/** Redirects are async (and Vite may reload once on a cold start): poll the URL. */
const waitPath = async (predicate, ms = 15000) => {
  const end = Date.now() + ms
  let current = ''
  while (Date.now() < end) {
    current = await path().catch(() => '')
    if (predicate(decodeURIComponent(current))) return current
    await new Promise((r) => setTimeout(r, 200))
  }
  throw new Error('URL stayed at ' + current)
}
let passed = 0
const step = async (name, fn) => {
  await fn()
  passed += 1
  console.log(`ok  ${String(passed).padStart(2)}  ${name}`)
}

const email = `e2e-${Date.now()}@example.com`
try {
  await step('logged-out visit to / redirects to /login?redirect=/', async () => {
    await goto('/')
    await waitPath((p) => p.startsWith('/login') && p.includes('redirect=/'))
  })

  await step('register shows a field error for mismatched passwords, then succeeds', async () => {
    await goto('/register')
    await run(
      `t.set('Email', '${email}'); t.set('Password', 'correct-horse'); t.set('Confirm password', 'nope'); t.click('Create account'); await t.wait('Passwords do not match.')`,
    )
    await run(
      `t.set('Confirm password', 'correct-horse'); t.click('Create account'); await t.wait('No habits to build yet.')`,
    )
    await waitPath((p) => p === '/')
  })

  await step('create a build habit through the modal', async () => {
    await run(
      `t.click('+ New habit'); await t.dialog('New habit'); t.set('Name', 'Read 20 pages'); t.click('Save habit'); await t.wait('Read 20 pages'); await t.noDialog()`,
    )
  })

  await step('mark today done: optimistic UI, server confirms streak 1', async () => {
    await run(`t.click('Mark done'); await t.wait('Done today'); await t.wait('1 day streak')`)
    const api = await run(
      `return (await (await fetch('/api/habits', { headers: { 'X-Timezone': Intl.DateTimeFormat().resolvedOptions().timeZone } })).json()).habits[0]`,
    )
    if (!api.loggedToday || api.streak.current !== 1) throw new Error(JSON.stringify(api.streak))
  })

  await step('create a break habit that started 5 days ago -> DAY 6 clean', async () => {
    await run(`
      const d = new Date(); d.setDate(d.getDate() - 5)
      const start = d.toLocaleDateString('en-CA')
      t.click('+ New habit'); await t.dialog('New habit'); t.click('Break a habit')
      t.set('Name', 'Smoking'); t.set('Start date', start); t.click('Save habit')
      await t.wait('Smoking'); await t.noDialog()`)
    await run(`await t.wait('DAY 6')`)
    await shot('e2e-dashboard')
  })

  await step('relapse asks for confirmation, resets to day 0, Undo restores day 6', async () => {
    await run(
      `t.click('I relapsed'); await t.dialog('Reset your clean streak?'); t.click('Yes, reset'); await t.wait('DAY 0'); await t.wait('Streak reset. Tomorrow is day 1.')`,
    )
    await run(`t.click('Undo'); await t.wait('DAY 6'); await t.wait('I relapsed')`)
  })

  await step('habit detail shows the weekly table', async () => {
    await run(
      `t.click('Read 20 pages'); await t.wait('Weekly completion'); await t.wait('(so far)')`,
    )
  })

  await step('create a goal linked to the build habit, progress 1 / 30', async () => {
    await goto('/goals')
    await run(
      `await t.wait('No goals yet.'); t.click('+ New goal'); await t.dialog('New goal'); t.set('Title', '30-day reading streak'); t.click('Save goal'); await t.wait('1 / 30 days done in a row')`,
    )
    await shot('e2e-goals')
  })

  await step('logout clears the session; /goals now redirects to login', async () => {
    await run(`t.click('Log out'); await t.wait('LOG IN')`)
    await goto('/goals')
    await waitPath((p) => p.startsWith('/login') && p.includes('redirect=/goals'))
  })

  await step('wrong password shows one generic message', async () => {
    await run(
      `t.set('Email', '${email}'); t.set('Password', 'wrong-password'); t.click('Log in'); await t.wait('Email or password is incorrect.')`,
    )
  })

  await step('correct password returns to the page that was asked for (/goals)', async () => {
    await run(
      `t.set('Password', 'correct-horse'); t.click('Log in'); await t.wait('30-day reading streak')`,
    )
    await waitPath((p) => p === '/goals')
  })

  console.log(`\nE2E PASSED: ${passed} steps`)
} catch (error) {
  console.log(`\nE2E FAILED at step ${passed + 1}: ${error.message}`)
  await shot('e2e-failure').catch(() => {})
  process.exitCode = 1
} finally {
  // Close gracefully and wait for the process: on Windows the profile stays locked until it exits.
  const exited = new Promise((resolve) => browser.once('exit', resolve))
  await Promise.race([send('Browser.close'), new Promise((r) => setTimeout(r, 2000))])
  ws.close()
  await Promise.race([exited, new Promise((r) => setTimeout(r, 5000))])
  if (browser.exitCode === null) browser.kill()
  try {
    rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 })
  } catch {
    // Best effort: a leftover temp profile must never turn a passing run into a failure.
  }
}
