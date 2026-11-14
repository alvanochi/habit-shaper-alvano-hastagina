import {
  startOfIsoWeek,
  type CreateHabitInput,
  type HabitDetailDto,
  type HabitDto,
  type HabitSummaryDto,
  type IsoDate,
  type UpdateHabitInput,
} from '@habit-shaper/shared'
import type { HabitRow } from '../../db/schema.ts'
import { notFound, validationError } from '../../lib/http-error.ts'
import { habitStreak } from '../../lib/streak.ts'
import { weekStat, weeklyStats } from '../../lib/weekly-stats.ts'
import type { HabitRepository } from './habit.repository.ts'

const toHabitDto = (habit: HabitRow): HabitDto => ({
  id: habit.id,
  name: habit.name,
  description: habit.description,
  type: habit.type,
  startDate: habit.startDate,
  createdAt: habit.createdAt.toISOString(),
})

/** Streak, today's state and the current week, computed from the habit's log dates (ascending). */
export const summarize = (habit: HabitRow, logs: IsoDate[], today: IsoDate): HabitSummaryDto => {
  const logged = new Set(logs)
  const weekStart = startOfIsoWeek(today)
  return {
    ...toHabitDto(habit),
    streak: habitStreak(habit.type, logs, habit.startDate, today),
    loggedToday: logged.has(today),
    thisWeek: {
      ...weekStat(weekStart, logged, habit.startDate, today),
      loggedDates: logs.filter((date) => date >= weekStart && date <= today),
    },
  }
}

const startDateField = (message: string) => validationError(message, { startDate: [message] })
const dateField = (message: string) => validationError(message, { date: [message] })

export const createHabitService = (habits: HabitRepository) => {
  const findOwned = async (userId: number, id: number): Promise<HabitRow> => {
    const habit = await habits.findForUser(id, userId)
    if (!habit) throw notFound('Habit')
    return habit
  }

  const summaryOf = async (habit: HabitRow, today: IsoDate): Promise<HabitSummaryDto> => {
    const logs = (await habits.logDatesByHabit([habit.id])).get(habit.id) ?? []
    return summarize(habit, logs, today)
  }

  return {
    list: async (userId: number, today: IsoDate): Promise<HabitSummaryDto[]> => {
      const rows = await habits.listByUser(userId)
      const logs = await habits.logDatesByHabit(rows.map((habit) => habit.id))
      return rows.map((habit) => summarize(habit, logs.get(habit.id) ?? [], today))
    },

    get: async (
      userId: number,
      id: number,
      today: IsoDate,
      weeks: number,
    ): Promise<HabitDetailDto> => {
      const habit = await findOwned(userId, id)
      const logs = (await habits.logDatesByHabit([habit.id])).get(habit.id) ?? []
      const history = weeklyStats(logs, habit.startDate, today, weeks)
      const windowStart = history.at(-1)?.weekStart ?? startOfIsoWeek(today)
      return {
        ...summarize(habit, logs, today),
        logs: logs.filter((date) => date >= windowStart && date <= today),
        weeks: history,
      }
    },

    create: async (
      userId: number,
      input: CreateHabitInput,
      today: IsoDate,
    ): Promise<HabitSummaryDto> => {
      if (input.startDate > today) throw startDateField('Start date cannot be in the future.')
      const habit = await habits.create(userId, {
        name: input.name,
        description: input.description ?? null,
        type: input.type,
        startDate: input.startDate,
      })
      return summarize(habit, [], today)
    },

    update: async (
      userId: number,
      id: number,
      patch: UpdateHabitInput,
      today: IsoDate,
    ): Promise<HabitSummaryDto> => {
      const habit = await findOwned(userId, id)
      if (patch.startDate !== undefined) {
        if (patch.startDate > today) throw startDateField('Start date cannot be in the future.')
        const firstLog = (await habits.logDatesByHabit([habit.id])).get(habit.id)?.[0]
        if (firstLog !== undefined && patch.startDate > firstLog) {
          throw startDateField(
            `There are logs on ${firstLog}; the start date must be on or before it.`,
          )
        }
      }
      const updated = await habits.update(habit.id, userId, patch)
      if (!updated) throw notFound('Habit')
      return summaryOf(updated, today)
    },

    remove: async (userId: number, id: number): Promise<void> => {
      if (!(await habits.remove(id, userId))) throw notFound('Habit')
    },

    /** build: mark the day done. break: record a relapse on that day. */
    logDay: async (
      userId: number,
      id: number,
      date: IsoDate,
      today: IsoDate,
    ): Promise<HabitSummaryDto> => {
      const habit = await findOwned(userId, id)
      if (date > today) throw dateField('You cannot log a day in the future.')
      if (date < habit.startDate) throw dateField('You cannot log a day before the habit started.')
      await habits.addLog(habit.id, date)
      return summaryOf(habit, today)
    },

    unlogDay: async (
      userId: number,
      id: number,
      date: IsoDate,
      today: IsoDate,
    ): Promise<HabitSummaryDto> => {
      const habit = await findOwned(userId, id)
      await habits.removeLog(habit.id, date)
      return summaryOf(habit, today)
    },
  }
}

export type HabitService = ReturnType<typeof createHabitService>
