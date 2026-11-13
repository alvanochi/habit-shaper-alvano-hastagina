import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { createApp } from './app.ts'
import { loadEnv } from './config/env.ts'
import type { Db } from './db/client.ts'
import { HttpError } from './lib/http-error.ts'
import { validate } from './lib/validate.ts'

const env = loadEnv({
  NODE_ENV: 'test',
  DB_USER: 'u',
  DB_PASSWORD: 'p',
  DB_NAME: 'n',
  JWT_SECRET: 'x'.repeat(32),
})

// Only `execute` is used by the health check; a stub is enough for these HTTP-level tests.
const fakeDb = (healthy: boolean) =>
  ({
    execute: async () => {
      if (!healthy) throw new Error('connection refused')
    },
  }) as unknown as Db

const buildApp = (healthy = true) =>
  createApp({ db: fakeDb(healthy), env, now: () => new Date('2026-11-13T20:30:00Z') })

describe('GET /api/health', () => {
  it('reports ok when the database answers', async () => {
    const res = await buildApp().request('/api/health')
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ status: 'ok', database: 'up' })
  })

  it('reports 503 when the database is down', async () => {
    const res = await buildApp(false).request('/api/health')
    expect(res.status).toBe(503)
    expect(await res.json()).toEqual({ status: 'degraded', database: 'down' })
  })

  it('sets security headers', async () => {
    const res = await buildApp().request('/api/health')
    expect(res.headers.get('x-content-type-options')).toBe('nosniff')
  })
})

describe('error handling', () => {
  const app = buildApp()
  app.get('/known', () => {
    throw new HttpError(409, 'CONFLICT', 'Already exists.')
  })
  app.get('/boom', () => {
    throw new Error('database password is hunter2')
  })
  app.post('/echo', validate('json', z.object({ email: z.email({ error: 'Bad email.' }) })), (c) =>
    c.json(c.req.valid('json')),
  )

  it('returns JSON 404 for unknown routes', async () => {
    const res = await app.request('/api/nope')
    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({
      error: { code: 'NOT_FOUND', message: 'Route GET /api/nope not found.' },
    })
  })

  it('maps HttpError to its status and code', async () => {
    const res = await app.request('/api/known')
    expect(res.status).toBe(409)
    expect(await res.json()).toEqual({ error: { code: 'CONFLICT', message: 'Already exists.' } })
  })

  it('hides internal error details behind a generic 500', async () => {
    const res = await app.request('/api/boom')
    expect(res.status).toBe(500)
    const text = await res.text()
    expect(text).not.toContain('hunter2')
    expect(JSON.parse(text).error.code).toBe('INTERNAL_ERROR')
  })

  it('returns 422 with per-field details for invalid input', async () => {
    const res = await app.request('/api/echo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'nope' }),
    })
    expect(res.status).toBe(422)
    expect(await res.json()).toEqual({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Some fields are invalid.',
        details: { email: ['Bad email.'] },
      },
    })
  })

  it('returns 400 for a malformed JSON body', async () => {
    const res = await app.request('/api/echo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{not json',
    })
    expect(res.status).toBe(400)
  })
})

describe('timezone middleware', () => {
  const app = buildApp()
  app.get('/today', (c) => c.json({ timeZone: c.get('timeZone'), today: c.get('today') }))

  it("uses the caller's zone from X-Timezone", async () => {
    const res = await app.request('/api/today', { headers: { 'X-Timezone': 'Asia/Jakarta' } })
    expect(await res.json()).toEqual({ timeZone: 'Asia/Jakarta', today: '2026-11-14' })
  })

  it('falls back to UTC for a missing or invalid zone', async () => {
    const res = await app.request('/api/today', { headers: { 'X-Timezone': 'Nowhere/Land' } })
    expect(await res.json()).toEqual({ timeZone: 'UTC', today: '2026-11-13' })
  })
})
