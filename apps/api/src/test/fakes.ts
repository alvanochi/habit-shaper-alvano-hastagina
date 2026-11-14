import type { ApiErrorBody, UserDto } from '@habit-shaper/shared'
import { loadEnv } from '../config/env.ts'
import type { Db } from '../db/client.ts'
import type { UserRow } from '../db/schema.ts'
import type { UserRepository } from '../modules/auth/auth.repository.ts'

export const testEnv = loadEnv({
  NODE_ENV: 'test',
  DB_USER: 'u',
  DB_PASSWORD: 'p',
  DB_NAME: 'n',
  JWT_SECRET: 'test-secret-that-is-at-least-32-characters',
})

/** Minimal Db stand-in: only `execute` (health check) is ever called when repositories are faked. */
export const fakeDb = (healthy = true) =>
  ({
    execute: async () => {
      if (!healthy) throw new Error('connection refused')
    },
  }) as unknown as Db

/** In-memory UserRepository with the same contract as the MySQL one, including the unique email. */
export const inMemoryUserRepository = (): UserRepository & { rows: UserRow[] } => {
  const rows: UserRow[] = []
  return {
    rows,
    findById: async (id) => rows.find((row) => row.id === id) ?? null,
    findByEmail: async (email) => rows.find((row) => row.email === email) ?? null,
    create: async (email, passwordHash) => {
      if (rows.some((row) => row.email === email)) throw { code: 'ER_DUP_ENTRY' }
      const now = new Date()
      const row: UserRow = {
        id: rows.length + 1,
        email,
        passwordHash,
        createdAt: now,
        updatedAt: now,
      }
      rows.push(row)
      return row
    },
  }
}

/** Shape of every JSON body the API returns, loose enough for assertions. */
export interface ApiJson {
  user?: UserDto
  error?: ApiErrorBody['error']
  [key: string]: unknown
}

export const readJson = async (res: Response): Promise<ApiJson> => (await res.json()) as ApiJson
