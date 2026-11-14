import { beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../../app.ts'
import {
  fakeDb,
  inMemoryHabitRepository,
  inMemoryUserRepository,
  readJson,
  registerAndGetCookie,
  testEnv,
} from '../../test/fakes.ts'

// "Today" is Friday 13 Nov 2026 for every request (UTC); its ISO week starts Monday 9 Nov.
const now = () => new Date('2026-11-13T10:00:00Z')

describe('habit routes', () => {
  let app: ReturnType<typeof createApp>
  let alice: string
  let bob: string

  const send = (method: string, path: string, cookie: string, body?: unknown) =>
    app.request(`/api/habits${path}`, {
      method,
      headers: { Cookie: cookie, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
    })

  const createHabit = async (cookie: string, body: Record<string, unknown>) => {
    const res = await send('POST', '', cookie, body)
    const habit = (await readJson(res)).habit
    if (!habit) throw new Error(`create failed: ${res.status}`)
    return habit
  }

  beforeEach(async () => {
    app = createApp({
      db: fakeDb(),
      env: testEnv,
      now,
      repositories: { users: inMemoryUserRepository(), habits: inMemoryHabitRepository() },
    })
    alice = await registerAndGetCookie(app, 'alice@example.com')
    bob = await registerAndGetCookie(app, 'bob@example.com')
  })

  it('requires a session', async () => {
    expect((await app.request('/api/habits')).status).toBe(401)
  })

  describe('create and list', () => {
    it('creates a build habit with an empty summary', async () => {
      const res = await send('POST', '', alice, {
        name: '  Read 20 pages ',
        type: 'build',
        startDate: '2026-11-11',
      })
      expect(res.status).toBe(201)
      expect((await readJson(res)).habit).toMatchObject({
        name: 'Read 20 pages',
        description: null,
        type: 'build',
        startDate: '2026-11-11',
        streak: { current: 0, longest: 0 },
        loggedToday: false,
        thisWeek: { weekStart: '2026-11-09', eligibleDays: 3, loggedDays: 0, loggedDates: [] },
      })
    })

    it('rejects a start date in the future and an unknown type', async () => {
      const future = await send('POST', '', alice, {
        name: 'Run',
        type: 'build',
        startDate: '2026-11-14',
      })
      expect(future.status).toBe(422)
      expect((await readJson(future)).error?.details).toHaveProperty('startDate')

      const badType = await send('POST', '', alice, {
        name: 'Run',
        type: 'maybe',
        startDate: '2026-11-13',
      })
      expect((await readJson(badType)).error?.details).toEqual({ type: ['Choose build or break.'] })
    })

    it("lists only the caller's habits", async () => {
      await createHabit(alice, { name: 'Read', type: 'build', startDate: '2026-11-01' })
      await createHabit(bob, { name: 'Smoking', type: 'break', startDate: '2026-11-01' })
      const habits = (await readJson(await send('GET', '', alice))).habits ?? []
      expect(habits.map((habit) => habit.name)).toEqual(['Read'])
    })
  })

  describe('daily log for a build habit', () => {
    it('marks today done, stays idempotent, and can be undone', async () => {
      const { id } = await createHabit(alice, {
        name: 'Read',
        type: 'build',
        startDate: '2026-11-01',
      })

      await send('PUT', `/${id}/logs/2026-11-12`, alice)
      const done = await readJson(await send('PUT', `/${id}/logs/2026-11-13`, alice))
      expect(done.habit).toMatchObject({
        streak: { current: 2, longest: 2 },
        loggedToday: true,
        thisWeek: { loggedDays: 2, unloggedDays: 3, loggedDates: ['2026-11-12', '2026-11-13'] },
      })

      const again = await readJson(await send('PUT', `/${id}/logs/2026-11-13`, alice))
      expect(again.habit?.streak).toEqual({ current: 2, longest: 2 })

      const undone = await readJson(await send('DELETE', `/${id}/logs/2026-11-13`, alice))
      expect(undone.habit).toMatchObject({ streak: { current: 1, longest: 1 }, loggedToday: false })
    })

    it('rejects future days, days before the start and malformed dates', async () => {
      const { id } = await createHabit(alice, {
        name: 'Read',
        type: 'build',
        startDate: '2026-11-10',
      })
      const future = await send('PUT', `/${id}/logs/2026-11-14`, alice)
      const beforeStart = await send('PUT', `/${id}/logs/2026-11-09`, alice)
      const malformed = await send('PUT', `/${id}/logs/13-11-2026`, alice)
      expect([future.status, beforeStart.status, malformed.status]).toEqual([422, 422, 422])
      expect((await readJson(future)).error?.message).toBe('You cannot log a day in the future.')
    })
  })

  describe('relapse for a break habit', () => {
    it('counts clean days and resets on relapse, keeping the best run', async () => {
      const { id } = await createHabit(alice, {
        name: 'Smoking',
        type: 'break',
        startDate: '2026-11-08',
      })
      const before = await readJson(await send('GET', '', alice))
      expect(before.habits?.[0]?.streak).toEqual({ current: 6, longest: 6 })

      const relapsed = await readJson(await send('PUT', `/${id}/logs/2026-11-13`, alice))
      expect(relapsed.habit).toMatchObject({
        streak: { current: 0, longest: 5 },
        loggedToday: true,
      })
    })
  })

  describe('detail', () => {
    it('returns weekly history clipped to the start date, newest first', async () => {
      const { id } = await createHabit(alice, {
        name: 'Read',
        type: 'build',
        startDate: '2026-11-01',
      })
      for (const day of ['2026-11-01', '2026-11-03', '2026-11-04', '2026-11-12']) {
        await send('PUT', `/${id}/logs/${day}`, alice)
      }
      const { habit } = await readJson(await send('GET', `/${id}`, alice))
      expect(
        habit?.weeks.map((week) => [week.weekStart, week.eligibleDays, week.loggedDays]),
      ).toEqual([
        ['2026-11-09', 5, 1],
        ['2026-11-02', 7, 2],
        ['2026-10-26', 1, 1], // only Sunday 1 Nov is on/after the start date
      ])
      expect(habit?.logs).toEqual(['2026-11-01', '2026-11-03', '2026-11-04', '2026-11-12'])
    })

    it('limits history with ?weeks and validates it', async () => {
      const { id } = await createHabit(alice, {
        name: 'Read',
        type: 'build',
        startDate: '2026-09-01',
      })
      const { habit } = await readJson(await send('GET', `/${id}?weeks=2`, alice))
      expect(habit?.weeks).toHaveLength(2)
      expect((await send('GET', `/${id}?weeks=0`, alice)).status).toBe(422)
    })
  })

  describe('update and delete', () => {
    it('renames a habit and keeps its type immutable', async () => {
      const { id } = await createHabit(alice, {
        name: 'Read',
        type: 'build',
        startDate: '2026-11-01',
      })
      const renamed = await readJson(
        await send('PATCH', `/${id}`, alice, { name: 'Read 30 pages' }),
      )
      expect(renamed.habit).toMatchObject({ name: 'Read 30 pages', type: 'build' })

      // `type` is not part of the update schema, so it is stripped and nothing is left to update.
      expect((await send('PATCH', `/${id}`, alice, { type: 'break' })).status).toBe(422)
    })

    it('refuses a start date after the first logged day', async () => {
      const { id } = await createHabit(alice, {
        name: 'Read',
        type: 'build',
        startDate: '2026-11-01',
      })
      await send('PUT', `/${id}/logs/2026-11-05`, alice)
      const res = await send('PATCH', `/${id}`, alice, { startDate: '2026-11-06' })
      expect(res.status).toBe(422)
      expect((await send('PATCH', `/${id}`, alice, { startDate: '2026-11-05' })).status).toBe(200)
    })

    it('deletes a habit', async () => {
      const { id } = await createHabit(alice, {
        name: 'Read',
        type: 'build',
        startDate: '2026-11-01',
      })
      expect((await send('DELETE', `/${id}`, alice)).status).toBe(204)
      expect((await send('GET', `/${id}`, alice)).status).toBe(404)
    })
  })

  describe('ownership', () => {
    it("answers 404 for every operation on another user's habit", async () => {
      const { id } = await createHabit(alice, {
        name: 'Read',
        type: 'build',
        startDate: '2026-11-01',
      })
      const attempts = await Promise.all([
        send('GET', `/${id}`, bob),
        send('PATCH', `/${id}`, bob, { name: 'Hacked' }),
        send('PUT', `/${id}/logs/2026-11-13`, bob),
        send('DELETE', `/${id}/logs/2026-11-13`, bob),
        send('DELETE', `/${id}`, bob),
      ])
      expect(attempts.map((res) => res.status)).toEqual([404, 404, 404, 404, 404])

      const { habit } = await readJson(await send('GET', `/${id}`, alice))
      expect(habit).toMatchObject({ name: 'Read', loggedToday: false })
    })

    it('validates the id parameter', async () => {
      expect((await send('GET', '/abc', alice)).status).toBe(422)
    })
  })
})
