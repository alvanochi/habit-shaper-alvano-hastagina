import type { IsoDate } from './schemas/common.ts'

/**
 * Calendar-day helpers. Dates stay 'YYYY-MM-DD' strings; arithmetic goes through a UTC day number
 * so daylight-saving shifts can never add or lose a day.
 */
const MS_PER_DAY = 86_400_000

const toDayNumber = (date: IsoDate): number => {
  const [year, month, day] = date.split('-').map(Number) as [number, number, number]
  return Date.UTC(year, month - 1, day) / MS_PER_DAY
}

const fromDayNumber = (dayNumber: number): IsoDate =>
  new Date(dayNumber * MS_PER_DAY).toISOString().slice(0, 10)

export const addDays = (date: IsoDate, days: number): IsoDate =>
  fromDayNumber(toDayNumber(date) + days)

/** `later - earlier` in whole days; negative when `later` is before `earlier`. */
export const diffDays = (later: IsoDate, earlier: IsoDate): number =>
  toDayNumber(later) - toDayNumber(earlier)

/** Every day from `from` to `to`, inclusive. Empty when `to` is before `from`. */
export const eachDay = (from: IsoDate, to: IsoDate): IsoDate[] => {
  const length = diffDays(to, from) + 1
  return Array.from({ length: Math.max(0, length) }, (_, index) => addDays(from, index))
}

/** Monday of the ISO week containing `date`. Day number 0 (1970-01-01) was a Thursday. */
export const startOfIsoWeek = (date: IsoDate): IsoDate => {
  const dayNumber = toDayNumber(date)
  const daysSinceMonday = (((dayNumber + 3) % 7) + 7) % 7
  return fromDayNumber(dayNumber - daysSinceMonday)
}

export const isValidTimeZone = (timeZone: string): boolean => {
  if (!timeZone) return false
  try {
    new Intl.DateTimeFormat('en-US', { timeZone })
    return true
  } catch {
    return false
  }
}

export const resolveTimeZone = (timeZone: string | undefined): string =>
  timeZone && isValidTimeZone(timeZone) ? timeZone : 'UTC'

/** The user's local calendar date at `now`. */
export const todayIn = (timeZone: string, now: Date = new Date()): IsoDate => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now)
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value
  return `${part('year')}-${part('month')}-${part('day')}`
}
