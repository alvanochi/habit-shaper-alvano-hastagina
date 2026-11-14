import type { ApiErrorBody, GoalDto, HabitDetailDto, IsoDate, UserDto } from '@habit-shaper/shared'
import { loadEnv } from '../config/env.ts'
import type { Db } from '../db/client.ts'
import type { GoalRow, HabitRow, UserRow } from '../db/schema.ts'
import type { UserRepository } from '../modules/auth/auth.repository.ts'
import type { GoalRepository, GoalWithHabit } from '../modules/goals/goal.repository.ts'
import type { HabitRepository } from '../modules/habits/habit.repository.ts'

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
  habit?: HabitDetailDto
  habits?: HabitDetailDto[]
  goal?: GoalDto
  goals?: GoalDto[]
  error?: ApiErrorBody['error']
  [key: string]: unknown
}

export const readJson = async (res: Response): Promise<ApiJson> => (await res.json()) as ApiJson

/** In-memory HabitRepository mirroring the MySQL one: user scoping and the unique (habit, day) log. */
export const inMemoryHabitRepository = (): HabitRepository => {
  let rows: HabitRow[] = []
  let logs: { habitId: number; logDate: IsoDate }[] = []
  let nextId = 1
  const findForUser = async (id: number, userId: number) =>
    rows.find((row) => row.id === id && row.userId === userId) ?? null

  return {
    findForUser,
    listByUser: async (userId) => rows.filter((row) => row.userId === userId),
    create: async (userId, values) => {
      const now = new Date()
      const row: HabitRow = { id: nextId++, userId, ...values, createdAt: now, updatedAt: now }
      rows = [...rows, row]
      return row
    },
    update: async (id, userId, patch) => {
      rows = rows.map((row) =>
        row.id === id && row.userId === userId ? { ...row, ...patch } : row,
      )
      return findForUser(id, userId)
    },
    remove: async (id, userId) => {
      const before = rows.length
      rows = rows.filter((row) => !(row.id === id && row.userId === userId))
      logs = logs.filter((log) => rows.some((row) => row.id === log.habitId)) // FK cascade
      return rows.length < before
    },
    logDatesByHabit: async (habitIds) =>
      new Map(
        habitIds.map((id) => [
          id,
          logs
            .filter((log) => log.habitId === id)
            .map((log) => log.logDate)
            .sort(),
        ]),
      ),
    addLog: async (habitId, logDate) => {
      if (!logs.some((log) => log.habitId === habitId && log.logDate === logDate)) {
        logs = [...logs, { habitId, logDate }]
      }
    },
    removeLog: async (habitId, logDate) => {
      logs = logs.filter((log) => !(log.habitId === habitId && log.logDate === logDate))
    },
  }
}

/** Registers a user through the real endpoint and returns the session cookie for later requests. */
export const registerAndGetCookie = async (
  app: { request: (path: string, init?: RequestInit) => Response | Promise<Response> },
  email: string,
): Promise<string> => {
  const res = await app.request('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'correct-horse' }),
  })
  return (res.headers.get('set-cookie') ?? '').split(';')[0] ?? ''
}

/**
 * In-memory GoalRepository. Goals whose habit is gone are hidden, like the FK cascade in MySQL.
 * Habit ownership is checked by the service before writes, as with the real repository.
 */
export const inMemoryGoalRepository = (habits: HabitRepository): GoalRepository => {
  let rows: GoalRow[] = []
  let nextId = 1

  const withHabit = async (goal: GoalRow): Promise<GoalWithHabit | null> => {
    const habit = await habits.findForUser(goal.habitId, goal.userId)
    return habit ? { goal, habit } : null
  }
  const findForUser = async (id: number, userId: number) => {
    const goal = rows.find((row) => row.id === id && row.userId === userId)
    return goal ? withHabit(goal) : null
  }

  return {
    findForUser,
    listByUser: async (userId) => {
      const joined = await Promise.all(rows.filter((row) => row.userId === userId).map(withHabit))
      return joined.filter((row): row is GoalWithHabit => row !== null)
    },
    create: async (userId, values) => {
      const now = new Date()
      const row: GoalRow = { id: nextId++, userId, ...values, createdAt: now, updatedAt: now }
      rows = [...rows, row]
      const created = await withHabit(row)
      if (!created) throw new Error('habit missing')
      return created
    },
    update: async (id, userId, patch) => {
      rows = rows.map((row) =>
        row.id === id && row.userId === userId ? { ...row, ...patch } : row,
      )
      return findForUser(id, userId)
    },
    remove: async (id, userId) => {
      const before = rows.length
      rows = rows.filter((row) => !(row.id === id && row.userId === userId))
      return rows.length < before
    },
  }
}
