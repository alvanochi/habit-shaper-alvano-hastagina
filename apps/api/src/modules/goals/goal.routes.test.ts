import { beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../../app.ts'
import {
  fakeDb,
  inMemoryGoalRepository,
  inMemoryHabitRepository,
  inMemoryUserRepository,
  readJson,
  registerAndGetCookie,
  testEnv,
} from '../../test/fakes.ts'
import { goalProgress } from './goal.service.ts'

// Today is Friday 13 Nov 2026 (UTC).
const now = () => new Date('2026-11-13T10:00:00Z')

describe('goalProgress', () => {
  it.each([
    { current: 0, target: 30, percent: 0, achieved: false },
    { current: 12, target: 30, percent: 40, achieved: false },
    { current: 2, target: 3, percent: 66, achieved: false }, // floored, never rounds up to "done"
    { current: 30, target: 30, percent: 100, achieved: true },
    { current: 45, target: 30, percent: 100, achieved: true }, // capped
  ])('$current / $target days -> $percent%', ({ current, target, percent, achieved }) => {
    expect(goalProgress(current, target)).toEqual({
      currentDays: current,
      targetDays: target,
      percent,
      achieved,
    })
  })
})

describe('goal routes', () => {
  let app: ReturnType<typeof createApp>
  let alice: string
  let bob: string

  const call = (method: string, path: string, cookie: string, body?: unknown) =>
    app.request(`/api${path}`, {
      method,
      headers: { Cookie: cookie, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
    })

  const habitFor = async (cookie: string, body: Record<string, unknown>) => {
    const habit = (await readJson(await call('POST', '/habits', cookie, body))).habit
    if (!habit) throw new Error('habit not created')
    return habit
  }

  const goalFor = async (cookie: string, body: Record<string, unknown>) => {
    const res = await call('POST', '/goals', cookie, body)
    const json = await readJson(res)
    return { res, json, goal: json.goal }
  }

  beforeEach(async () => {
    const habits = inMemoryHabitRepository()
    app = createApp({
      db: fakeDb(),
      env: testEnv,
      now,
      repositories: {
        users: inMemoryUserRepository(),
        habits,
        goals: inMemoryGoalRepository(habits),
      },
    })
    alice = await registerAndGetCookie(app, 'alice@example.com')
    bob = await registerAndGetCookie(app, 'bob@example.com')
  })

  it('requires a session', async () => {
    expect((await app.request('/api/goals')).status).toBe(401)
  })

  it("creates a goal linked to a build habit, with progress from the habit's streak", async () => {
    const read = await habitFor(alice, { name: 'Read', type: 'build', startDate: '2026-11-01' })
    for (const day of ['2026-11-11', '2026-11-12', '2026-11-13']) {
      await call('PUT', `/habits/${read.id}/logs/${day}`, alice)
    }

    const { res, goal } = await goalFor(alice, {
      habitId: read.id,
      title: '30-day reading streak',
      targetDays: 30,
      deadline: '2026-12-31',
    })
    expect(res.status).toBe(201)
    expect(goal).toMatchObject({
      title: '30-day reading streak',
      targetDays: 30,
      deadline: '2026-12-31',
      habit: { id: read.id, name: 'Read', type: 'build' },
      progress: { currentDays: 3, targetDays: 30, percent: 10, achieved: false },
    })
  })

  it('uses the clean streak for a break habit and marks it achieved', async () => {
    const smoking = await habitFor(alice, {
      name: 'Smoking',
      type: 'break',
      startDate: '2026-11-04',
    })
    const { goal } = await goalFor(alice, {
      habitId: smoking.id,
      title: 'One clean week',
      targetDays: 7,
    })
    expect(goal?.deadline).toBeNull()
    expect(goal?.progress).toEqual({ currentDays: 10, targetDays: 7, percent: 100, achieved: true })
  })

  it("refuses to link a goal to someone else's habit", async () => {
    const bobsHabit = await habitFor(bob, { name: 'Run', type: 'build', startDate: '2026-11-01' })
    const { res, json } = await goalFor(alice, {
      habitId: bobsHabit.id,
      title: 'Steal',
      targetDays: 5,
    })
    expect(res.status).toBe(422)
    expect(json.error?.details).toEqual({ habitId: ['Pick one of your habits.'] })
  })

  it('validates title and target days', async () => {
    const read = await habitFor(alice, { name: 'Read', type: 'build', startDate: '2026-11-01' })
    const { res, json } = await goalFor(alice, { habitId: read.id, title: ' ', targetDays: 0 })
    expect(res.status).toBe(422)
    expect(Object.keys(json.error?.details ?? {})).toEqual(['title', 'targetDays'])
  })

  it('edits a goal, including relinking it and clearing the deadline', async () => {
    const read = await habitFor(alice, { name: 'Read', type: 'build', startDate: '2026-11-01' })
    const smoking = await habitFor(alice, {
      name: 'Smoking',
      type: 'break',
      startDate: '2026-11-11',
    })
    const { goal } = await goalFor(alice, {
      habitId: read.id,
      title: 'Read more',
      targetDays: 10,
      deadline: '2026-12-01',
    })

    const res = await call('PATCH', `/goals/${goal?.id}`, alice, {
      habitId: smoking.id,
      targetDays: 6,
      deadline: null,
    })
    expect(res.status).toBe(200)
    expect((await readJson(res)).goal).toMatchObject({
      title: 'Read more',
      deadline: null,
      habit: { name: 'Smoking', type: 'break' },
      progress: { currentDays: 3, targetDays: 6, percent: 50 },
    })
  })

  it('lists only the caller’s goals and deletes them', async () => {
    const read = await habitFor(alice, { name: 'Read', type: 'build', startDate: '2026-11-01' })
    const { goal } = await goalFor(alice, { habitId: read.id, title: 'Mine', targetDays: 5 })

    expect((await readJson(await call('GET', '/goals', bob))).goals).toEqual([])
    expect((await call('DELETE', `/goals/${goal?.id}`, bob)).status).toBe(404)
    expect((await call('PATCH', `/goals/${goal?.id}`, bob, { title: 'Hacked' })).status).toBe(404)

    expect((await call('DELETE', `/goals/${goal?.id}`, alice)).status).toBe(204)
    expect((await readJson(await call('GET', '/goals', alice))).goals).toEqual([])
  })

  it('removes goals together with their habit', async () => {
    const read = await habitFor(alice, { name: 'Read', type: 'build', startDate: '2026-11-01' })
    await goalFor(alice, { habitId: read.id, title: 'Linked', targetDays: 5 })
    await call('DELETE', `/habits/${read.id}`, alice)
    expect((await readJson(await call('GET', '/goals', alice))).goals).toEqual([])
  })
})
