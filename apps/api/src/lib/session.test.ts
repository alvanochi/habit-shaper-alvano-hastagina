import { describe, expect, it } from 'vitest'
import { sign } from 'hono/jwt'
import { signSession, verifySession } from './session.ts'

const secret = 's'.repeat(32)

describe('session tokens', () => {
  it('round-trips the user id', async () => {
    const token = await signSession(42, secret)
    expect(await verifySession(token, secret)).toBe(42)
  })

  it('rejects a token signed with another secret', async () => {
    const token = await signSession(42, 'o'.repeat(32))
    expect(await verifySession(token, secret)).toBeNull()
  })

  it('rejects an expired token', async () => {
    const eightDaysAgo = Math.floor(Date.now() / 1000) - 8 * 24 * 3600
    const token = await signSession(42, secret, eightDaysAgo)
    expect(await verifySession(token, secret)).toBeNull()
  })

  it('rejects tokens with another algorithm or a bad subject', async () => {
    const hs512 = await sign({ sub: '42', exp: Date.now() / 1000 + 60 }, secret, 'HS512')
    const badSub = await sign({ sub: 'admin', exp: Date.now() / 1000 + 60 }, secret, 'HS256')
    expect(await verifySession(hs512, secret)).toBeNull()
    expect(await verifySession(badSub, secret)).toBeNull()
    expect(await verifySession('garbage', secret)).toBeNull()
  })
})
