import { beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../../app.ts'
import { signSession } from '../../lib/session.ts'
import { fakeDb, inMemoryUserRepository, readJson, testEnv } from '../../test/fakes.ts'

const json = (body: unknown, cookie?: string) => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
  body: JSON.stringify(body),
})

/** "hs_session=abc; Path=/; HttpOnly" -> "hs_session=abc" */
const sessionCookie = (res: Response) => (res.headers.get('set-cookie') ?? '').split(';')[0] ?? ''

describe('auth routes', () => {
  let users: ReturnType<typeof inMemoryUserRepository>
  let app: ReturnType<typeof createApp>
  const credentials = { email: 'Alvano@Example.com ', password: 'correct-horse' }

  beforeEach(() => {
    users = inMemoryUserRepository()
    app = createApp({ db: fakeDb(), env: testEnv, repositories: { users } })
  })

  const register = () => app.request('/api/auth/register', json(credentials))

  describe('POST /register', () => {
    it('creates the user, normalises the email and starts a session', async () => {
      const res = await register()
      expect(res.status).toBe(201)
      const { user } = await readJson(res)
      expect(user).toMatchObject({ id: 1, email: 'alvano@example.com' })
      expect(user).not.toHaveProperty('passwordHash')

      const setCookie = res.headers.get('set-cookie') ?? ''
      expect(setCookie).toMatch(/^hs_session=[\w-]+\.[\w-]+\.[\w-]+;/)
      expect(setCookie).toContain('HttpOnly')
      expect(setCookie).toContain('SameSite=Lax')
      expect(setCookie).toContain('Max-Age=604800')
    })

    it('stores a hash, never the password', async () => {
      await register()
      expect(users.rows[0]?.passwordHash).toMatch(/^scrypt\$/)
      expect(users.rows[0]?.passwordHash).not.toContain(credentials.password)
    })

    it('rejects a second account with the same email (any casing)', async () => {
      await register()
      const res = await app.request(
        '/api/auth/register',
        json({ ...credentials, email: 'ALVANO@example.com' }),
      )
      expect(res.status).toBe(409)
      expect((await readJson(res)).error?.code).toBe('EMAIL_TAKEN')
    })

    it('validates email and password strength', async () => {
      const res = await app.request('/api/auth/register', json({ email: 'nope', password: '123' }))
      expect(res.status).toBe(422)
      expect(Object.keys((await readJson(res)).error?.details ?? {})).toEqual(['email', 'password'])
    })
  })

  describe('POST /login', () => {
    beforeEach(register)

    it('starts a session with the right password', async () => {
      const res = await app.request(
        '/api/auth/login',
        json({ email: 'alvano@example.com', password: credentials.password }),
      )
      expect(res.status).toBe(200)
      expect((await readJson(res)).user?.email).toBe('alvano@example.com')
      expect(sessionCookie(res)).toMatch(/^hs_session=/)
    })

    it('gives the same answer for a wrong password and an unknown email', async () => {
      const wrongPassword = await app.request(
        '/api/auth/login',
        json({ email: 'alvano@example.com', password: 'wrong-password' }),
      )
      const unknownEmail = await app.request(
        '/api/auth/login',
        json({ email: 'nobody@example.com', password: 'wrong-password' }),
      )
      expect(wrongPassword.status).toBe(401)
      expect(unknownEmail.status).toBe(401)
      expect(await readJson(wrongPassword)).toEqual(await readJson(unknownEmail))
      expect(wrongPassword.headers.get('set-cookie')).toBeNull()
    })
  })

  describe('GET /me and POST /logout', () => {
    it('returns the current user for a valid session', async () => {
      const cookie = sessionCookie(await register())
      const res = await app.request('/api/auth/me', { headers: { Cookie: cookie } })
      expect(res.status).toBe(200)
      expect((await readJson(res)).user?.email).toBe('alvano@example.com')
    })

    it('rejects requests without a session', async () => {
      const res = await app.request('/api/auth/me')
      expect(res.status).toBe(401)
      expect((await readJson(res)).error?.code).toBe('UNAUTHENTICATED')
    })

    it('rejects a forged session cookie', async () => {
      const forged = await signSession(1, 'attacker-secret-that-is-32-characters-long')
      const res = await app.request('/api/auth/me', { headers: { Cookie: `hs_session=${forged}` } })
      expect(res.status).toBe(401)
    })

    it('treats a session for a deleted account as logged out', async () => {
      const token = await signSession(999, testEnv.JWT_SECRET)
      const res = await app.request('/api/auth/me', { headers: { Cookie: `hs_session=${token}` } })
      expect(res.status).toBe(401)
    })

    it('clears the cookie on logout', async () => {
      const res = await app.request('/api/auth/logout', { method: 'POST' })
      expect(res.status).toBe(204)
      expect(res.headers.get('set-cookie')).toMatch(/^hs_session=; Max-Age=0;/)
    })
  })
})
