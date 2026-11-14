import { and, asc, eq } from 'drizzle-orm'
import type { IsoDate } from '@habit-shaper/shared'
import type { Db } from '../../db/client.ts'
import { goals, habits, type GoalRow, type HabitRow } from '../../db/schema.ts'

export interface NewGoal {
  habitId: number
  title: string
  targetDays: number
  deadline: IsoDate | null
}

export type GoalPatch = Partial<NewGoal>

export type LinkedHabit = Pick<HabitRow, 'id' | 'name' | 'type' | 'startDate'>
export interface GoalWithHabit {
  goal: GoalRow
  habit: LinkedHabit
}

export const createGoalRepository = (db: Db) => {
  const selectWithHabit = () =>
    db
      .select({
        goal: goals,
        habit: { id: habits.id, name: habits.name, type: habits.type, startDate: habits.startDate },
      })
      .from(goals)
      .innerJoin(habits, eq(goals.habitId, habits.id))

  const ownedBy = (id: number, userId: number) => and(eq(goals.id, id), eq(goals.userId, userId))

  const findForUser = async (id: number, userId: number): Promise<GoalWithHabit | null> =>
    (await selectWithHabit().where(ownedBy(id, userId)).limit(1))[0] ?? null

  return {
    findForUser,

    listByUser: (userId: number): Promise<GoalWithHabit[]> =>
      selectWithHabit().where(eq(goals.userId, userId)).orderBy(asc(goals.id)),

    create: async (userId: number, values: NewGoal): Promise<GoalWithHabit> => {
      const [inserted] = await db
        .insert(goals)
        .values({ ...values, userId })
        .$returningId()
      const goal = inserted && (await findForUser(inserted.id, userId))
      if (!goal) throw new Error('Goal insert did not return a row')
      return goal
    },

    update: async (id: number, userId: number, patch: GoalPatch): Promise<GoalWithHabit | null> => {
      await db.update(goals).set(patch).where(ownedBy(id, userId))
      return findForUser(id, userId)
    },

    remove: async (id: number, userId: number): Promise<boolean> => {
      const [result] = await db.delete(goals).where(ownedBy(id, userId))
      return result.affectedRows > 0
    },
  }
}

export type GoalRepository = ReturnType<typeof createGoalRepository>
