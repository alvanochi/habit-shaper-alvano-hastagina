/**
 * TEMPORARY design-to-code fixtures: lets every page be reviewed in the browser before the API is
 * wired in. Deleted in the integration step, when routes switch to TanStack Query.
 */
import {
  addDays,
  eachDay,
  startOfIsoWeek,
  type GoalDto,
  type HabitDetailDto,
  type HabitType,
  type IsoDate,
  type WeekStatDto,
} from '@habit-shaper/shared'
import { localToday } from '../lib/dates.ts'

export const demoUser = {
  id: 1,
  email: 'alvano@example.com',
  createdAt: '2026-09-01T00:00:00.000Z',
}

const weekStat = (
  weekStart: IsoDate,
  logged: Set<IsoDate>,
  start: IsoDate,
  today: IsoDate,
): WeekStatDto => {
  const eligible = eachDay(weekStart, addDays(weekStart, 6)).filter((d) => d >= start && d <= today)
  const loggedDays = eligible.filter((d) => logged.has(d)).length
  return {
    weekStart,
    eligibleDays: eligible.length,
    loggedDays,
    unloggedDays: eligible.length - loggedDays,
    rate: eligible.length ? loggedDays / eligible.length : 0,
  }
}

const streakOf = (type: HabitType, logs: IsoDate[], start: IsoDate, today: IsoDate) => {
  const logged = new Set(logs)
  const days = eachDay(start, today)
  let current = 0
  let longest = 0
  let run = 0
  for (const day of days) {
    const good = type === 'build' ? logged.has(day) : !logged.has(day)
    run = good ? run + 1 : 0
    longest = Math.max(longest, run)
  }
  if (type === 'build') {
    let cursor = logged.has(today) ? today : addDays(today, -1)
    while (logged.has(cursor)) {
      current += 1
      cursor = addDays(cursor, -1)
    }
  } else {
    current = run
  }
  return { current, longest }
}

const demoHabit = (
  id: number,
  name: string,
  type: HabitType,
  startOffset: number,
  /** Days ago that are logged (build: done, break: relapse). */
  loggedDaysAgo: number[],
  description: string | null = null,
): HabitDetailDto => {
  const today = localToday()
  const startDate = addDays(today, -startOffset)
  const logs = loggedDaysAgo
    .map((ago) => addDays(today, -ago))
    .filter((d) => d >= startDate)
    .sort()
  const logged = new Set(logs)
  const currentWeek = startOfIsoWeek(today)
  const weeks = Array.from({ length: 8 }, (_, i) => addDays(currentWeek, -7 * i))
    .filter((weekStart, i) => i === 0 || weekStart >= startOfIsoWeek(startDate))
    .map((weekStart) => weekStat(weekStart, logged, startDate, today))
  return {
    id,
    name,
    description,
    type,
    startDate,
    createdAt: `${startDate}T08:00:00.000Z`,
    streak: streakOf(type, logs, startDate, today),
    loggedToday: logged.has(today),
    thisWeek: {
      ...weekStat(currentWeek, logged, startDate, today),
      loggedDates: logs.filter((d) => d >= currentWeek),
    },
    logs: logs.filter((d) => d >= (weeks.at(-1)?.weekStart ?? currentWeek)),
    weeks,
  }
}

const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i)

export const createDemoHabits = (): HabitDetailDto[] => [
  demoHabit(
    1,
    'Read 20 pages',
    'build',
    70,
    [...range(1, 12), ...range(14, 33), 36, 37, 40, 41, 43, 50],
    'A chapter before bed instead of the phone.',
  ),
  demoHabit(2, 'Meditate 10 minutes', 'build', 30, [0, 1, 2, 3, 6, 7, 9, 12, 13]),
  demoHabit(3, 'Smoking', 'break', 45, [6, 21, 29]),
  demoHabit(4, 'Doomscrolling', 'break', 23, []),
]

export const createDemoGoals = (habits: HabitDetailDto[]): GoalDto[] => {
  const goal = (
    id: number,
    title: string,
    habitId: number,
    targetDays: number,
    deadline: IsoDate | null,
  ): GoalDto => {
    const habit = habits.find((h) => h.id === habitId) ?? habits[0]!
    const current = habit.streak.current
    return {
      id,
      title,
      targetDays,
      deadline,
      createdAt: habit.createdAt,
      habit: { id: habit.id, name: habit.name, type: habit.type },
      progress: {
        currentDays: current,
        targetDays,
        percent: Math.min(100, Math.floor((current / targetDays) * 100)),
        achieved: current >= targetDays,
      },
    }
  }
  return [
    goal(1, '30-day reading streak', 1, 30, addDays(localToday(), 45)),
    goal(2, 'Smoke-free for 90 days', 3, 90, null),
    goal(3, 'Three weeks off the feed', 4, 21, addDays(localToday(), 10)),
  ]
}
