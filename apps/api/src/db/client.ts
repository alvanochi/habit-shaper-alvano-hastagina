import { sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/mysql2'
import mysql from 'mysql2/promise'
import type { Env } from '../config/env.ts'
import * as schema from './schema.ts'

export const createDb = (env: Env) => {
  const pool = mysql.createPool({
    host: env.DB_HOST,
    port: env.DB_PORT,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    database: env.DB_NAME,
    connectionLimit: 10,
    // DATE columns stay 'YYYY-MM-DD' strings; never let the driver turn them into JS Dates.
    dateStrings: true,
    timezone: 'Z',
  })
  const db = drizzle({ client: pool, schema, mode: 'default' })
  return { db, pool }
}

export type Db = ReturnType<typeof createDb>['db']

export const pingDb = async (db: Db): Promise<void> => {
  await db.execute(sql`select 1`)
}

/** Retries the first connection so the API survives starting a few seconds before MySQL is ready. */
export const waitForDb = async (db: Db, attempts = 15, delayMs = 2000): Promise<void> => {
  for (let attempt = 1; ; attempt += 1) {
    try {
      await pingDb(db)
      return
    } catch (error) {
      if (attempt >= attempts) throw error
      console.warn(`Database not reachable (attempt ${attempt}/${attempts}), retrying...`)
      await new Promise((resolve) => setTimeout(resolve, delayMs))
    }
  }
}
