import { describe, expect, it } from 'vitest'
import { buildStreak, cleanStreak, habitStreak } from './streak.ts'

// Cases mirror the tables in docs/data-model.md §4.2 and §4.3. Today is Friday 13 Nov 2026.
const today = '2026-11-13'
const nov = (...days: number[]) => days.map((d) => `2026-11-${String(d).padStart(2, '0')}`)

describe('buildStreak', () => {
  it.each([
    { name: 'done through today', done: nov(11, 12, 13), current: 3, longest: 3 },
    {
      name: 'today still pending keeps the streak alive',
      done: nov(11, 12),
      current: 2,
      longest: 2,
    },
    { name: 'yesterday missed breaks the streak', done: nov(10, 11), current: 0, longest: 2 },
    {
      name: 'old long run is the longest',
      done: nov(1, 2, 3, 4, 5, 12, 13),
      current: 2,
      longest: 5,
    },
    { name: 'no logs', done: [], current: 0, longest: 0 },
  ])('$name', ({ done, current, longest }) => {
    expect(buildStreak(done, today)).toEqual({ current, longest })
  })

  it('ignores duplicates, order and future dates', () => {
    expect(buildStreak(nov(13, 12, 12, 14, 15), today)).toEqual({ current: 2, longest: 2 })
  })

  it('crosses month boundaries', () => {
    expect(buildStreak(['2026-10-30', '2026-10-31', '2026-11-01'], '2026-11-01')).toEqual({
      current: 3,
      longest: 3,
    })
  })
})

describe('cleanStreak', () => {
  it.each([
    {
      name: 'no relapse: start day counts as day 1',
      start: '2026-11-08',
      relapses: [],
      current: 6,
      longest: 6,
    },
    {
      name: 'counts from the last relapse',
      start: '2026-11-01',
      relapses: nov(7),
      current: 6,
      longest: 6,
    },
    {
      name: 'relapse today resets to 0 and keeps the best',
      start: '2026-11-01',
      relapses: nov(13),
      current: 0,
      longest: 12,
    },
    { name: 'started today', start: '2026-11-13', relapses: [], current: 1, longest: 1 },
  ])('$name', ({ start, relapses, current, longest }) => {
    expect(cleanStreak(relapses, start, today)).toEqual({ current, longest })
  })

  it('finds the longest clean run between relapses', () => {
    // clean runs: 1-2 (2), 4-10 (7), 12-13 (2)
    expect(cleanStreak(nov(3, 11), '2026-11-01', today)).toEqual({ current: 2, longest: 7 })
  })

  it('treats back-to-back relapses as zero-length runs', () => {
    expect(cleanStreak(nov(12, 13), '2026-11-12', today)).toEqual({ current: 0, longest: 0 })
  })

  it('ignores relapses before the start date or in the future', () => {
    expect(cleanStreak(['2026-10-01', '2026-11-20'], '2026-11-08', today)).toEqual({
      current: 6,
      longest: 6,
    })
  })

  it('returns zeros for a habit that starts in the future', () => {
    expect(cleanStreak([], '2026-11-20', today)).toEqual({ current: 0, longest: 0 })
  })
})

describe('habitStreak', () => {
  it('dispatches on habit type', () => {
    expect(habitStreak('build', nov(12, 13), '2026-11-01', today)).toEqual({
      current: 2,
      longest: 2,
    })
    expect(habitStreak('break', nov(12), '2026-11-01', today)).toEqual({ current: 1, longest: 11 })
  })
})
