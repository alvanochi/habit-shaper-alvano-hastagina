import { Hono } from 'hono'
import { loginSchema, registerSchema } from '@habit-shaper/shared'
import type { AppEnv } from '../../app.ts'
import type { Env } from '../../config/env.ts'
import { setSessionCookie, clearSessionCookie, signSession } from '../../lib/session.ts'
import { validate } from '../../lib/validate.ts'
import { requireAuth } from '../../middleware/auth.ts'
import type { AuthService } from './auth.service.ts'

export const authRoutes = ({ auth, env }: { auth: AuthService; env: Env }) =>
  new Hono<AppEnv>()
    .post('/register', validate('json', registerSchema), async (c) => {
      const user = await auth.register(c.req.valid('json'))
      setSessionCookie(c, await signSession(user.id, env.JWT_SECRET), env)
      return c.json({ user }, 201)
    })

    .post('/login', validate('json', loginSchema), async (c) => {
      const user = await auth.login(c.req.valid('json'))
      setSessionCookie(c, await signSession(user.id, env.JWT_SECRET), env)
      return c.json({ user })
    })

    .post('/logout', (c) => {
      clearSessionCookie(c, env)
      return c.body(null, 204)
    })

    .get('/me', requireAuth(env), async (c) => c.json({ user: await auth.me(c.get('userId')) }))
