import {
  addDays,
  diffDays,
  type HabitType,
  type IsoDate,
  type StreakDto,
} from '@habit-shaper/shared'

/** Unique dates within [from, to], ascending. ISO strings sort chronologically. */
const datesInRange = (dates: IsoDate[], from: IsoDate | null, to: IsoDate): IsoDate[] =>
  [...new Set(dates)].filter((date) => date <= to && (from === null || date >= from)).sort()

/**
 * Build habit: consecutive done days.
 * The current streak ends today, or yesterday while today is still pending.
 */
export const buildStreak = (doneDates: IsoDate[], today: IsoDate): StreakDto => {
  const done = datesInRange(doneDates, null, today)
  const doneSet = new Set(done)

  let longest = 0
  let run = 0
  done.forEach((date, index) => {
    const previous = done[index - 1]
    run = previous !== undefined && diffDays(date, previous) === 1 ? run + 1 : 1
    longest = Math.max(longest, run)
  })

  let current = 0
  let cursor = doneSet.has(today) ? today : addDays(today, -1)
  while (doneSet.has(cursor)) {
    current += 1
    cursor = addDays(cursor, -1)
  }

  return { current, longest }
}

/**
 * Break habit: consecutive clean days.
 * The start date is clean day 1; a relapse day is day 0 and the next day is day 1 again.
 */
export const cleanStreak = (
  relapseDates: IsoDate[],
  startDate: IsoDate,
  today: IsoDate,
): StreakDto => {
  if (today < startDate) return { current: 0, longest: 0 }

  const relapses = datesInRange(relapseDates, startDate, today)
  const lastRelapse = relapses.at(-1)
  const current =
    lastRelapse === undefined ? diffDays(today, startDate) + 1 : diffDays(today, lastRelapse)

  // Clean runs: start -> first relapse, between relapses, last relapse -> today.
  const runs = relapses.map((relapse, index) => {
    const previous = relapses[index - 1]
    return previous === undefined ? diffDays(relapse, startDate) : diffDays(relapse, previous) - 1
  })

  return { current, longest: Math.max(current, ...runs) }
}

export const habitStreak = (
  type: HabitType,
  loggedDates: IsoDate[],
  startDate: IsoDate,
  today: IsoDate,
): StreakDto =>
  type === 'build'
    ? buildStreak(datesInRange(loggedDates, startDate, today), today)
    : cleanStreak(loggedDates, startDate, today)
