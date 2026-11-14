import { createMiddleware } from 'hono/factory'
import type { Env } from '../config/env.ts'
import { readSessionCookie, verifySession } from '../lib/session.ts'
import { unauthenticated } from '../modules/auth/auth.service.ts'

export type AuthVariables = { userId: number }

/** Rejects the request with 401 unless it carries a valid session cookie; exposes `userId`. */
export const requireAuth = (env: Env) =>
  createMiddleware<{ Variables: AuthVariables }>(async (c, next) => {
    const token = readSessionCookie(c)
    const userId = token ? await verifySession(token, env.JWT_SECRET) : null
    if (userId === null) throw unauthenticated()
    c.set('userId', userId)
    await next()
  })
