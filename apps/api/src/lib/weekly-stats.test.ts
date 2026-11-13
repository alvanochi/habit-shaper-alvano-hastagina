import { describe, expect, it } from 'vitest'
import { weekStat, weeklyStats } from './weekly-stats.ts'

// Today is Friday 13 Nov 2026; its ISO week starts Monday 9 Nov.
const today = '2026-11-13'

describe('weekStat', () => {
  it('counts only days up to today in the current week', () => {
    const logged = new Set(['2026-11-09', '2026-11-10', '2026-11-12'])
    expect(weekStat('2026-11-09', logged, '2026-09-01', today)).toEqual({
      weekStart: '2026-11-09',
      eligibleDays: 5, // Mon..Fri
      loggedDays: 3,
      unloggedDays: 2, // missed Wed + today not done yet
      rate: 0.6,
    })
  })

  it('clips the first week to the habit start date', () => {
    const logged = new Set(['2026-11-12'])
    expect(weekStat('2026-11-09', logged, '2026-11-11', today)).toMatchObject({
      eligibleDays: 3, // Wed..Fri
      loggedDays: 1,
      unloggedDays: 2,
    })
  })

  it('uses all seven days of a past week', () => {
    const logged = new Set([
      '2026-11-02',
      '2026-11-03',
      '2026-11-04',
      '2026-11-05',
      '2026-11-06',
      '2026-11-07',
      '2026-11-08',
    ])
    expect(weekStat('2026-11-02', logged, '2026-09-01', today)).toMatchObject({
      eligibleDays: 7,
      loggedDays: 7,
      unloggedDays: 0,
      rate: 1,
    })
  })

  it('ignores logs outside the week or outside the eligible range', () => {
    const logged = new Set(['2026-11-01', '2026-11-08', '2026-11-16'])
    expect(weekStat('2026-11-09', logged, '2026-09-01', today).loggedDays).toBe(0)
  })

  it('returns a zero rate when no day is eligible', () => {
    expect(weekStat('2026-11-09', new Set(), '2026-11-20', today)).toMatchObject({
      eligibleDays: 0,
      loggedDays: 0,
      unloggedDays: 0,
      rate: 0,
    })
  })
})

describe('weeklyStats', () => {
  it('returns the requested number of weeks, newest first', () => {
    const stats = weeklyStats(['2026-11-12', '2026-11-03'], '2026-09-01', today, 3)
    expect(stats.map((w) => w.weekStart)).toEqual(['2026-11-09', '2026-11-02', '2026-10-26'])
    expect(stats.map((w) => w.loggedDays)).toEqual([1, 1, 0])
  })

  it('stops at the week that contains the start date', () => {
    const stats = weeklyStats([], '2026-11-04', today, 8)
    expect(stats.map((w) => w.weekStart)).toEqual(['2026-11-09', '2026-11-02'])
  })

  it('returns the current week even when the habit starts in the future', () => {
    const stats = weeklyStats([], '2026-11-20', today, 8)
    expect(stats).toHaveLength(1)
    expect(stats[0]?.eligibleDays).toBe(0)
  })
})
