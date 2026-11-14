import { sql } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createIntegrationContext, dayInZone, signUp } from './setup.ts'

/*
 * What the in-memory fakes cannot prove: real SQL, constraints, cascades, concurrency and
 * how MySQL hands DATE values back. Runs against a *_test database (see setup.ts).
 */
let ctx: Awaited<ReturnType<typeof createIntegrationContext>>

beforeAll(async () => {
  ctx = await createIntegrationContext()
})
beforeEach(async () => {
  await ctx.reset()
})
afterAll(async () => {
  await ctx?.close()
})

const today = () => dayInZone('UTC')
const daysAgo = (n: number) => dayInZone('UTC', -n)

describe('auth against MySQL', () => {
  it('rejects one of two simultaneous sign-ups for the same email (unique key)', async () => {
    const register = () =>
      ctx.app.request('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'race@example.com', password: 'correct-horse' }),
      })
    const statuses = (await Promise.all([register(), register(), register()]))
      .map((r) => r.status)
      .sort()
    expect(statuses).toEqual([201, 409, 409])
    const [rows] = await ctx.db.execute(sql`SELECT COUNT(*) AS n FROM users`)
    expect((rows as unknown as { n: number }[])[0]?.n).toBe(1)
  })

  it('stores only a scrypt hash and returns ISO timestamps', async () => {
    const alice = await signUp(ctx.app, 'alice@example.com')
    const me = await alice.call('GET', '/auth/me')
    expect(me.body.user?.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/)
    const [rows] = await ctx.db.execute(sql`SELECT password_hash FROM users`)
    expect((rows as unknown as { password_hash: string }[])[0]?.password_hash).toMatch(/^scrypt\$/)
  })
})

describe('habits against MySQL', () => {
  it('keeps one row per day even when the same day is logged concurrently', async () => {
    const alice = await signUp(ctx.app, 'alice@example.com')
    const { body } = await alice.call('POST', '/habits', {
      name: 'Read',
      type: 'build',
      startDate: daysAgo(3),
    })
    const id = body.habit?.id
    await Promise.all(
      Array.from({ length: 5 }, () => alice.call('PUT', `/habits/${id}/logs/${today()}`)),
    )

    const [rows] = await ctx.db.execute(sql`SELECT COUNT(*) AS n FROM habit_logs`)
    expect((rows as unknown as { n: number }[])[0]?.n).toBe(1)
    const detail = await alice.call('GET', `/habits/${id}`)
    expect(detail.body.habit?.streak).toEqual({ current: 1, longest: 1 })
  })

  it('computes streaks and weekly stats from stored DATE values', async () => {
    const alice = await signUp(ctx.app, 'alice@example.com')
    const { body } = await alice.call('POST', '/habits', {
      name: 'Read',
      type: 'build',
      startDate: daysAgo(10),
    })
    const id = body.habit?.id
    for (const n of [0, 1, 2, 5, 6]) await alice.call('PUT', `/habits/${id}/logs/${daysAgo(n)}`)

    const { body: detail } = await alice.call('GET', `/habits/${id}?weeks=4`)
    expect(detail.habit?.streak).toEqual({ current: 3, longest: 3 })
    expect(detail.habit?.logs).toEqual([daysAgo(6), daysAgo(5), daysAgo(2), daysAgo(1), daysAgo(0)])
    const totalLogged = detail.habit?.weeks.reduce((sum, week) => sum + week.loggedDays, 0)
    expect(totalLogged).toBe(5)
  })

  it('resets a clean streak on relapse and keeps the longest run', async () => {
    const alice = await signUp(ctx.app, 'alice@example.com')
    const { body } = await alice.call('POST', '/habits', {
      name: 'Smoking',
      type: 'break',
      startDate: daysAgo(9),
    })
    expect(body.habit?.streak).toEqual({ current: 10, longest: 10 })

    const relapse = await alice.call('PUT', `/habits/${body.habit?.id}/logs/${today()}`)
    expect(relapse.body.habit?.streak).toEqual({ current: 0, longest: 9 })
  })

  it("uses the caller's time zone for today", async () => {
    // Pacific/Kiritimati is UTC+14 and Pacific/Pago_Pago UTC-11: their calendars always differ by a day.
    const ahead = await signUp(ctx.app, 'ahead@example.com', 'Pacific/Kiritimati')
    const behind = await signUp(ctx.app, 'behind@example.com', 'Pacific/Pago_Pago')
    const aheadToday = dayInZone('Pacific/Kiritimati')
    const behindToday = dayInZone('Pacific/Pago_Pago')
    expect(aheadToday).not.toBe(behindToday)

    const a = await ahead.call('POST', '/habits', {
      name: 'Run',
      type: 'build',
      startDate: aheadToday,
    })
    const b = await behind.call('POST', '/habits', {
      name: 'Run',
      type: 'build',
      startDate: behindToday,
    })
    expect(a.status).toBe(201)
    expect(b.status).toBe(201)
    // The ahead user's "today" is the behind user's tomorrow: in the future for them.
    const futureForBehind = await behind.call(
      'PUT',
      `/habits/${b.body.habit?.id}/logs/${aheadToday}`,
    )
    expect(futureForBehind.status).toBe(422)
  })

  it('deleting a habit cascades to its logs and goals', async () => {
    const alice = await signUp(ctx.app, 'alice@example.com')
    const { body } = await alice.call('POST', '/habits', {
      name: 'Read',
      type: 'build',
      startDate: daysAgo(2),
    })
    const id = body.habit?.id
    await alice.call('PUT', `/habits/${id}/logs/${today()}`)
    await alice.call('POST', '/goals', { habitId: id, title: '30 days', targetDays: 30 })

    expect((await alice.call('DELETE', `/habits/${id}`)).status).toBe(204)
    const [rows] = await ctx.db.execute(
      sql`SELECT (SELECT COUNT(*) FROM habit_logs) AS logs, (SELECT COUNT(*) FROM goals) AS goals`,
    )
    expect((rows as unknown as { logs: number; goals: number }[])[0]).toEqual({ logs: 0, goals: 0 })
  })
})

describe('ownership against MySQL', () => {
  it("never exposes or changes another user's data", async () => {
    const alice = await signUp(ctx.app, 'alice@example.com')
    const bob = await signUp(ctx.app, 'bob@example.com')
    const habit = (
      await alice.call('POST', '/habits', { name: 'Read', type: 'build', startDate: daysAgo(1) })
    ).body.habit
    const goal = (
      await alice.call('POST', '/goals', { habitId: habit?.id, title: 'Mine', targetDays: 5 })
    ).body.goal

    const attempts = await Promise.all([
      bob.call('GET', `/habits/${habit?.id}`),
      bob.call('PATCH', `/habits/${habit?.id}`, { name: 'Hacked' }),
      bob.call('PUT', `/habits/${habit?.id}/logs/${today()}`),
      bob.call('DELETE', `/habits/${habit?.id}`),
      bob.call('PATCH', `/goals/${goal?.id}`, { title: 'Hacked' }),
      bob.call('DELETE', `/goals/${goal?.id}`),
    ])
    expect(attempts.map((a) => a.status)).toEqual([404, 404, 404, 404, 404, 404])
    expect(
      (await bob.call('POST', '/goals', { habitId: habit?.id, title: 'x', targetDays: 3 })).status,
    ).toBe(422)
    expect((await bob.call('GET', '/habits')).body.habits).toEqual([])

    const mine = await alice.call('GET', `/habits/${habit?.id}`)
    expect(mine.body.habit).toMatchObject({ name: 'Read', loggedToday: false })
    expect((await alice.call('GET', '/goals')).body.goals?.[0]?.title).toBe('Mine')
  })
})

describe('goals against MySQL', () => {
  it('follows the linked habit streak through the join', async () => {
    const alice = await signUp(ctx.app, 'alice@example.com')
    const habit = (
      await alice.call('POST', '/habits', { name: 'Read', type: 'build', startDate: daysAgo(5) })
    ).body.habit
    for (const n of [0, 1, 2]) await alice.call('PUT', `/habits/${habit?.id}/logs/${daysAgo(n)}`)

    const created = await alice.call('POST', '/goals', {
      habitId: habit?.id,
      title: 'One week',
      targetDays: 7,
      deadline: dayInZone('UTC', 30),
    })
    expect(created.status).toBe(201)
    expect(created.body.goal).toMatchObject({
      deadline: dayInZone('UTC', 30),
      habit: { name: 'Read', type: 'build' },
      progress: { currentDays: 3, targetDays: 7, percent: 42, achieved: false },
    })

    const cleared = await alice.call('PATCH', `/goals/${created.body.goal?.id}`, {
      deadline: null,
      targetDays: 3,
    })
    expect(cleared.body.goal).toMatchObject({
      deadline: null,
      progress: { percent: 100, achieved: true },
    })
  })
})
