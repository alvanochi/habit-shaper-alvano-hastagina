import { createMiddleware } from 'hono/factory'
import { resolveTimeZone, todayIn, type IsoDate } from '@habit-shaper/shared'

export const TIMEZONE_HEADER = 'X-Timezone'

export type TimezoneVariables = {
  timeZone: string
  /** The user's local calendar date for this request. */
  today: IsoDate
}

/** Resolves the caller's day from the X-Timezone header (IANA name); unknown zones fall back to UTC. */
export const timezone = (now: () => Date = () => new Date()) =>
  createMiddleware<{ Variables: TimezoneVariables }>(async (c, next) => {
    const timeZone = resolveTimeZone(c.req.header(TIMEZONE_HEADER))
    c.set('timeZone', timeZone)
    c.set('today', todayIn(timeZone, now()))
    await next()
  })
