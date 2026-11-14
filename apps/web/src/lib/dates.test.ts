import { describe, expect, it } from 'vitest'
import {
  browserTimeZone,
  formatDayMonth,
  formatLongDate,
  formatPercent,
  formatShortDate,
  localToday,
  weekDays,
} from './dates.ts'

describe('localToday', () => {
  it('returns the calendar date of the given instant in the given zone', () => {
    const instant = new Date('2026-11-13T20:30:00Z')
    expect(localToday(instant, 'Asia/Jakarta')).toBe('2026-11-14')
    expect(localToday(instant, 'UTC')).toBe('2026-11-13')
  })
})

describe('browserTimeZone', () => {
  it('returns a non-empty IANA zone name', () => {
    expect(browserTimeZone()).toMatch(/\S+/)
  })
})

describe('formatting', () => {
  // Formatting must not shift the day, whatever the machine's zone is.
  it('formats a long heading date', () => {
    expect(formatLongDate('2026-11-13')).toBe('Friday, 13 November')
  })

  it('formats a short card date', () => {
    expect(formatShortDate('2026-11-13')).toBe('13 Nov 2026')
    expect(formatShortDate('2027-01-01')).toBe('1 Jan 2027')
  })

  it('formats a 0..1 rate as a whole percentage', () => {
    expect(formatPercent(0.6)).toBe('60%')
    expect(formatPercent(2 / 3)).toBe('67%')
    expect(formatPercent(0)).toBe('0%')
  })
})

describe('weekDays', () => {
  it('lists the seven dates of the week starting on the given Monday', () => {
    expect(weekDays('2026-11-09')).toEqual([
      { date: '2026-11-09', label: 'M' },
      { date: '2026-11-10', label: 'T' },
      { date: '2026-11-11', label: 'W' },
      { date: '2026-11-12', label: 'T' },
      { date: '2026-11-13', label: 'F' },
      { date: '2026-11-14', label: 'S' },
      { date: '2026-11-15', label: 'S' },
    ])
  })

  it('crosses month boundaries', () => {
    expect(
      weekDays('2026-11-30')
        .map((day) => day.date)
        .at(-1),
    ).toBe('2026-12-06')
  })
})

describe('formatDayMonth', () => {
  it('formats a compact week label', () => {
    expect(formatDayMonth('2026-11-09')).toBe('9 Nov')
  })
})
