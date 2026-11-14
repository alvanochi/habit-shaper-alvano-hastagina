import { z } from 'zod'
import { isoDateSchema, type IsoDate } from './common.ts'

export const HABIT_TYPES = ['build', 'break'] as const
export const habitTypeSchema = z.enum(HABIT_TYPES, { error: 'Choose build or break.' })
/** build: a log row means "done that day". break: a log row means "relapsed that day". */
export type HabitType = z.infer<typeof habitTypeSchema>

const nameSchema = z
  .string()
  .trim()
  .min(1, 'Give the habit a name.')
  .max(100, 'Keep the name under 100 characters.')
const descriptionSchema = z
  .string()
  .trim()
  .max(500, 'Keep the description under 500 characters.')
  .transform((value) => (value === '' ? null : value))
  .nullable()

export const createHabitSchema = z.object({
  name: nameSchema,
  description: descriptionSchema.optional(),
  type: habitTypeSchema,
  startDate: isoDateSchema,
})
export type CreateHabitInput = z.infer<typeof createHabitSchema>

/** Type is immutable: changing it would change the meaning of every existing log. */
export const updateHabitSchema = z
  .object({
    name: nameSchema,
    description: descriptionSchema,
    startDate: isoDateSchema,
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0, { error: 'Nothing to update.' })
export type UpdateHabitInput = z.infer<typeof updateHabitSchema>

export const habitLogParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
  date: isoDateSchema,
})

export const HABIT_HISTORY_DEFAULT_WEEKS = 8
export const habitDetailQuerySchema = z.object({
  weeks: z.coerce.number().int().min(1).max(52).default(HABIT_HISTORY_DEFAULT_WEEKS),
})

export interface HabitDto {
  id: number
  name: string
  description: string | null
  type: HabitType
  startDate: IsoDate
  createdAt: string
}

export interface StreakDto {
  /** build: consecutive done days. break: consecutive clean days. */
  current: number
  longest: number
}

/** One ISO week (Monday to Sunday), clipped to the habit's start date and to today. */
export interface WeekStatDto {
  weekStart: IsoDate
  /** Days of this week that count: on/after start date and not in the future. */
  eligibleDays: number
  /** build: days done. break: relapse days. */
  loggedDays: number
  /** build: days missed. break: clean days. Always eligibleDays - loggedDays. */
  unloggedDays: number
  /** loggedDays / eligibleDays, 0..1 (0 when no eligible days). */
  rate: number
}

export interface HabitSummaryDto extends HabitDto {
  streak: StreakDto
  /** build: done today. break: relapsed today. */
  loggedToday: boolean
  /** Logged dates in the current ISO week, for the week strip. */
  thisWeek: WeekStatDto & { loggedDates: IsoDate[] }
}

export interface HabitDetailDto extends HabitSummaryDto {
  /** Logged dates in the requested window, ascending. */
  logs: IsoDate[]
  /** Newest week first. */
  weeks: WeekStatDto[]
}
