import { sql } from 'drizzle-orm'
import { createApp } from '../src/app.ts'
import { loadEnv } from '../src/config/env.ts'
import { createDb, waitForDb } from '../src/db/client.ts'
import { runMigrations } from '../src/db/migrate.ts'
import type { ApiJson } from '../src/test/fakes.ts'

/**
 * Real app + real MySQL. Refuses to run unless the database name ends with "_test",
 * because every test truncates all tables.
 */
export const createIntegrationContext = async () => {
  const env = loadEnv({ ...process.env, NODE_ENV: 'test' })
  if (!env.DB_NAME.endsWith('_test')) {
    throw new Error(
      `Refusing to run integration tests against "${env.DB_NAME}": use a *_test database.`,
    )
  }
  const { db, pool } = createDb(env)
  await waitForDb(db, 30, 1000)
  await runMigrations(db)

  const app = createApp({ db, env })

  return {
    db,
    app,
    /** Empties every table between tests (children first is not needed with checks off). */
    reset: async () => {
      await db.execute(sql`SET FOREIGN_KEY_CHECKS = 0`)
      for (const table of ['habit_logs', 'goals', 'habits', 'users']) {
        await db.execute(sql.raw(`TRUNCATE TABLE \`${table}\``))
      }
      await db.execute(sql`SET FOREIGN_KEY_CHECKS = 1`)
    },
    close: () => pool.end(),
  }
}

type App = Awaited<ReturnType<typeof createIntegrationContext>>['app']

/** A signed-in client: keeps its session cookie and time zone like a browser would. */
export const signUp = async (app: App, email: string, timeZone = 'UTC') => {
  const res = await app.request('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'correct-horse' }),
  })
  if (res.status !== 201) throw new Error(`register failed: ${res.status} ${await res.text()}`)
  const cookie = (res.headers.get('set-cookie') ?? '').split(';')[0] ?? ''

  const call = async (method: string, path: string, body?: unknown) => {
    const response = await app.request(`/api${path}`, {
      method,
      headers: {
        Cookie: cookie,
        'X-Timezone': timeZone,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    })
    const text = await response.text()
    return { status: response.status, body: (text ? JSON.parse(text) : {}) as ApiJson }
  }
  return { cookie, call }
}

/** Calendar date `days` from today in the given zone, as the API computes it. */
export const dayInZone = (timeZone: string, days = 0) => {
  const now = new Date(Date.now() + days * 86_400_000)
  return new Intl.DateTimeFormat('en-CA', { timeZone }).format(now)
}
