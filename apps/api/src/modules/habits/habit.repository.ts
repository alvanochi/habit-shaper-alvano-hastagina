import { and, asc, eq, inArray } from 'drizzle-orm'
import type { HabitType, IsoDate } from '@habit-shaper/shared'
import type { Db } from '../../db/client.ts'
import { habitLogs, habits, type HabitRow } from '../../db/schema.ts'

export interface NewHabit {
  name: string
  description: string | null
  type: HabitType
  startDate: IsoDate
}

export type HabitPatch = Partial<Pick<NewHabit, 'name' | 'description' | 'startDate'>>

/** Every habit query is scoped by userId, so another user's habit is simply "not found". */
export const createHabitRepository = (db: Db) => {
  const ownedBy = (id: number, userId: number) => and(eq(habits.id, id), eq(habits.userId, userId))

  const findForUser = async (id: number, userId: number): Promise<HabitRow | null> =>
    (await db.select().from(habits).where(ownedBy(id, userId)).limit(1))[0] ?? null

  return {
    findForUser,

    listByUser: (userId: number): Promise<HabitRow[]> =>
      db.select().from(habits).where(eq(habits.userId, userId)).orderBy(asc(habits.id)),

    create: async (userId: number, values: NewHabit): Promise<HabitRow> => {
      const [inserted] = await db
        .insert(habits)
        .values({ ...values, userId })
        .$returningId()
      const habit = inserted && (await findForUser(inserted.id, userId))
      if (!habit) throw new Error('Habit insert did not return a row')
      return habit
    },

    update: async (id: number, userId: number, patch: HabitPatch): Promise<HabitRow | null> => {
      await db.update(habits).set(patch).where(ownedBy(id, userId))
      return findForUser(id, userId)
    },

    remove: async (id: number, userId: number): Promise<boolean> => {
      const [result] = await db.delete(habits).where(ownedBy(id, userId))
      return result.affectedRows > 0
    },

    /** All logged dates per habit, ascending. Callers have already checked ownership of the ids. */
    logDatesByHabit: async (habitIds: number[]): Promise<Map<number, IsoDate[]>> => {
      const byHabit = new Map<number, IsoDate[]>(habitIds.map((id) => [id, []]))
      if (habitIds.length === 0) return byHabit
      const rows = await db
        .select({ habitId: habitLogs.habitId, logDate: habitLogs.logDate })
        .from(habitLogs)
        .where(inArray(habitLogs.habitId, habitIds))
        .orderBy(asc(habitLogs.logDate))
      rows.forEach((row) => byHabit.get(row.habitId)?.push(row.logDate))
      return byHabit
    },

    /** Idempotent thanks to the unique (habit_id, log_date) key. */
    addLog: async (habitId: number, date: IsoDate): Promise<void> => {
      await db
        .insert(habitLogs)
        .values({ habitId, logDate: date })
        .onDuplicateKeyUpdate({ set: { logDate: date } })
    },

    removeLog: async (habitId: number, date: IsoDate): Promise<void> => {
      await db
        .delete(habitLogs)
        .where(and(eq(habitLogs.habitId, habitId), eq(habitLogs.logDate, date)))
    },
  }
}

export type HabitRepository = ReturnType<typeof createHabitRepository>
