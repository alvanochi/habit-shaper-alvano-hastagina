import { z } from 'zod'
import { isoDateSchema, type IsoDate } from './common.ts'
import type { HabitType } from './habit.ts'

export const GOAL_TARGET_MAX_DAYS = 3650

const titleSchema = z
  .string()
  .trim()
  .min(1, 'Give the goal a title.')
  .max(150, 'Keep the title under 150 characters.')
const targetDaysSchema = z.coerce
  .number()
  .int('Use whole days.')
  .min(1, 'Target must be at least 1 day.')
  .max(GOAL_TARGET_MAX_DAYS, `Target must be at most ${GOAL_TARGET_MAX_DAYS} days.`)

export const createGoalSchema = z.object({
  habitId: z.coerce.number().int().positive({ error: 'Pick a habit.' }),
  title: titleSchema,
  targetDays: targetDaysSchema,
  deadline: isoDateSchema.nullable().optional(),
})
export type CreateGoalInput = z.infer<typeof createGoalSchema>

export const updateGoalSchema = createGoalSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, { error: 'Nothing to update.' })
export type UpdateGoalInput = z.infer<typeof updateGoalSchema>

export interface GoalProgressDto {
  /** Current streak of the linked habit (build: done days, break: clean days). */
  currentDays: number
  targetDays: number
  /** 0..100, capped. */
  percent: number
  achieved: boolean
}

export interface GoalDto {
  id: number
  title: string
  targetDays: number
  deadline: IsoDate | null
  createdAt: string
  habit: { id: number; name: string; type: HabitType }
  progress: GoalProgressDto
}
