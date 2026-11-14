import { addDays, todayIn, type IsoDate } from '@habit-shaper/shared'

export const browserTimeZone = (): string => Intl.DateTimeFormat().resolvedOptions().timeZone

/** The user's calendar date; must match what the API calls "today" for the X-Timezone we send. */
export const localToday = (now: Date = new Date(), timeZone: string = browserTimeZone()): IsoDate =>
  todayIn(timeZone, now)

// ISO dates are formatted as UTC midnight so the shown day never shifts with the machine's zone.
const asUtcDate = (date: IsoDate) => new Date(`${date}T00:00:00Z`)

const longFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'UTC',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})
const shortFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

/** "Friday, 13 November" */
export const formatLongDate = (date: IsoDate): string => {
  const parts = longFormat.formatToParts(asUtcDate(date))
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value
  return `${part('weekday')}, ${part('day')} ${part('month')}`
}

/** "13 Nov 2026" */
export const formatShortDate = (date: IsoDate): string => shortFormat.format(asUtcDate(date))

const dayMonthFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
})

/** "9 Nov" */
export const formatDayMonth = (date: IsoDate): string => dayMonthFormat.format(asUtcDate(date))

/** 0.666 -> "67%" */
export const formatPercent = (rate: number): string => `${Math.round(rate * 100)}%`

const WEEKDAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const

/** The seven days of an ISO week, for week strips and history grids. */
export const weekDays = (weekStart: IsoDate): { date: IsoDate; label: string }[] =>
  WEEKDAY_LABELS.map((label, index) => ({ date: addDays(weekStart, index), label }))
