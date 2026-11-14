import type {
  CreateGoalInput,
  GoalDto,
  GoalProgressDto,
  IsoDate,
  UpdateGoalInput,
} from '@habit-shaper/shared'
import { notFound, validationError } from '../../lib/http-error.ts'
import { habitStreak } from '../../lib/streak.ts'
import type { HabitRepository } from '../habits/habit.repository.ts'
import type { GoalRepository, GoalWithHabit } from './goal.repository.ts'

/** Progress is the linked habit's current streak (done days or clean days) against the target. */
export const goalProgress = (currentDays: number, targetDays: number): GoalProgressDto => ({
  currentDays,
  targetDays,
  percent: Math.min(100, Math.floor((currentDays / targetDays) * 100)),
  achieved: currentDays >= targetDays,
})

export const createGoalService = (goals: GoalRepository, habits: HabitRepository) => {
  const toDtos = async (rows: GoalWithHabit[], today: IsoDate): Promise<GoalDto[]> => {
    const logs = await habits.logDatesByHabit([...new Set(rows.map((row) => row.habit.id))])
    return rows.map(({ goal, habit }) => {
      const streak = habitStreak(habit.type, logs.get(habit.id) ?? [], habit.startDate, today)
      return {
        id: goal.id,
        title: goal.title,
        targetDays: goal.targetDays,
        deadline: goal.deadline,
        createdAt: goal.createdAt.toISOString(),
        habit: { id: habit.id, name: habit.name, type: habit.type },
        progress: goalProgress(streak.current, goal.targetDays),
      }
    })
  }

  const toDto = async (row: GoalWithHabit, today: IsoDate): Promise<GoalDto> => {
    const [dto] = await toDtos([row], today)
    if (!dto) throw new Error('Goal mapping produced no result')
    return dto
  }

  /** A goal may only point at one of the caller's own habits. */
  const assertOwnHabit = async (userId: number, habitId: number) => {
    if (!(await habits.findForUser(habitId, userId))) {
      throw validationError('Pick one of your habits.', { habitId: ['Pick one of your habits.'] })
    }
  }

  return {
    list: async (userId: number, today: IsoDate): Promise<GoalDto[]> =>
      toDtos(await goals.listByUser(userId), today),

    create: async (userId: number, input: CreateGoalInput, today: IsoDate): Promise<GoalDto> => {
      await assertOwnHabit(userId, input.habitId)
      const row = await goals.create(userId, {
        habitId: input.habitId,
        title: input.title,
        targetDays: input.targetDays,
        deadline: input.deadline ?? null,
      })
      return toDto(row, today)
    },

    update: async (
      userId: number,
      id: number,
      patch: UpdateGoalInput,
      today: IsoDate,
    ): Promise<GoalDto> => {
      if (!(await goals.findForUser(id, userId))) throw notFound('Goal')
      if (patch.habitId !== undefined) await assertOwnHabit(userId, patch.habitId)
      const row = await goals.update(id, userId, patch)
      if (!row) throw notFound('Goal')
      return toDto(row, today)
    },

    remove: async (userId: number, id: number): Promise<void> => {
      if (!(await goals.remove(id, userId))) throw notFound('Goal')
    },
  }
}

export type GoalService = ReturnType<typeof createGoalService>
