import { describe, expect, it } from 'vitest'
import { habitFixture } from '../test/render.tsx'
import { safeRedirect, toggleTodayOptimistically } from './optimistic.ts'

const today = '2026-11-13'

describe('toggleTodayOptimistically', () => {
  it('build: marking today done extends the streak and fills today', () => {
    const next = toggleTodayOptimistically(
      habitFixture({ streak: { current: 12, longest: 12 } }),
      today,
    )
    expect(next.loggedToday).toBe(true)
    expect(next.streak).toEqual({ current: 13, longest: 13 })
    expect(next.thisWeek.loggedDates.at(-1)).toBe(today)
    expect(next.thisWeek).toMatchObject({ loggedDays: 4, unloggedDays: 1 })
  })

  it('build: undoing today shrinks the streak but keeps the record', () => {
    const done = habitFixture({
      loggedToday: true,
      streak: { current: 13, longest: 20 },
      thisWeek: { ...habitFixture().thisWeek, loggedDates: ['2026-11-12', today] },
    })
    const next = toggleTodayOptimistically(done, today)
    expect(next.streak).toEqual({ current: 12, longest: 20 })
    expect(next.thisWeek.loggedDates).toEqual(['2026-11-12'])
  })

  it('break: a relapse resets the clean streak, undo restores it', () => {
    const clean = habitFixture({ type: 'break', streak: { current: 6, longest: 14 } })
    const relapsed = toggleTodayOptimistically(clean, today)
    expect(relapsed.streak).toEqual({ current: 0, longest: 14 })
    expect(relapsed.loggedToday).toBe(true)

    expect(toggleTodayOptimistically(relapsed, today, 6).streak).toEqual({
      current: 6,
      longest: 14,
    })
  })

  it('never mutates the cached object', () => {
    const habit = habitFixture()
    const snapshot = structuredClone(habit)
    toggleTodayOptimistically(habit, today)
    expect(habit).toEqual(snapshot)
  })
})

describe('safeRedirect', () => {
  it.each([
    ['/habits/3', '/habits/3'],
    ['/goals?x=1', '/goals?x=1'],
    [undefined, '/'],
    ['', '/'],
    ['https://evil.example', '/'],
    ['//evil.example', '/'],
    ['/\\evil.example', '/'],
    ['javascript:alert(1)', '/'],
  ])('%s -> %s', (input, expected) => {
    expect(safeRedirect(input)).toBe(expected)
  })
})
