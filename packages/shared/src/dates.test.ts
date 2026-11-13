import { describe, expect, it } from 'vitest'
import {
  addDays,
  diffDays,
  eachDay,
  isValidTimeZone,
  resolveTimeZone,
  startOfIsoWeek,
  todayIn,
} from './dates.ts'

describe('todayIn', () => {
  // 2026-11-13T20:30Z is already Saturday 14 Nov in Jakarta (UTC+7) but still Friday in New York.
  const instant = new Date('2026-11-13T20:30:00Z')

  it('returns the calendar date in the given time zone', () => {
    expect(todayIn('UTC', instant)).toBe('2026-11-13')
    expect(todayIn('Asia/Jakarta', instant)).toBe('2026-11-14')
    expect(todayIn('America/New_York', instant)).toBe('2026-11-13')
  })
})

describe('time zone validation', () => {
  it('accepts IANA zones and rejects garbage', () => {
    expect(isValidTimeZone('Asia/Jakarta')).toBe(true)
    expect(isValidTimeZone('Mars/Olympus')).toBe(false)
    expect(isValidTimeZone('')).toBe(false)
  })

  it('falls back to UTC when the zone is missing or invalid', () => {
    expect(resolveTimeZone('Asia/Jakarta')).toBe('Asia/Jakarta')
    expect(resolveTimeZone(undefined)).toBe('UTC')
    expect(resolveTimeZone('not-a-zone')).toBe('UTC')
  })
})

describe('calendar arithmetic', () => {
  it('adds days across month and year boundaries', () => {
    expect(addDays('2026-11-13', 1)).toBe('2026-11-14')
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
    expect(addDays('2028-03-01', -1)).toBe('2028-02-29')
  })

  it('counts whole days between two dates', () => {
    expect(diffDays('2026-11-13', '2026-11-13')).toBe(0)
    expect(diffDays('2026-11-13', '2026-11-08')).toBe(5)
    expect(diffDays('2026-11-08', '2026-11-13')).toBe(-5)
    expect(diffDays('2027-01-01', '2026-12-31')).toBe(1)
  })

  it('lists every day of an inclusive range', () => {
    expect(eachDay('2026-11-29', '2026-12-02')).toEqual([
      '2026-11-29',
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
    ])
    expect(eachDay('2026-11-13', '2026-11-12')).toEqual([])
  })

  it('finds the Monday that starts the ISO week', () => {
    expect(startOfIsoWeek('2026-11-13')).toBe('2026-11-09') // Friday
    expect(startOfIsoWeek('2026-11-09')).toBe('2026-11-09') // Monday
    expect(startOfIsoWeek('2026-11-15')).toBe('2026-11-09') // Sunday
    expect(startOfIsoWeek('2027-01-01')).toBe('2026-12-28') // across a year
  })
})
