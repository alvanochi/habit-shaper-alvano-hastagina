import type { Context } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { sign, verify } from 'hono/jwt'
import type { Env } from '../config/env.ts'

export const SESSION_COOKIE = 'hs_session'
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7
const ALGORITHM = 'HS256'

export const signSession = (
  userId: number,
  secret: string,
  nowSeconds = Math.floor(Date.now() / 1000),
) =>
  sign(
    { sub: String(userId), iat: nowSeconds, exp: nowSeconds + SESSION_TTL_SECONDS },
    secret,
    ALGORITHM,
  )

/** Returns the user id for a valid, unexpired token signed with our secret and algorithm; otherwise null. */
export const verifySession = async (token: string, secret: string): Promise<number | null> => {
  try {
    const payload = await verify(token, secret, ALGORITHM)
    const userId = Number(payload.sub)
    return Number.isInteger(userId) && userId > 0 ? userId : null
  } catch {
    return null
  }
}

// httpOnly: unreadable from JS (limits XSS damage). SameSite=Lax + same-origin API: no CSRF from other sites.
const cookieOptions = (env: Env) =>
  ({
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: 'Lax',
    path: '/',
  }) as const

export const setSessionCookie = (c: Context, token: string, env: Env) =>
  setCookie(c, SESSION_COOKIE, token, { ...cookieOptions(env), maxAge: SESSION_TTL_SECONDS })

export const clearSessionCookie = (c: Context, env: Env) =>
  deleteCookie(c, SESSION_COOKIE, cookieOptions(env))

export const readSessionCookie = (c: Context) => getCookie(c, SESSION_COOKIE)
