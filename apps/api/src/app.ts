import { Hono } from 'hono'
import { logger } from 'hono/logger'
import { secureHeaders } from 'hono/secure-headers'
import type { Env } from './config/env.ts'
import { pingDb, type Db } from './db/client.ts'
import { errorHandler, notFoundHandler } from './middleware/error-handler.ts'
import { timezone, type TimezoneVariables } from './middleware/timezone.ts'

export interface AppDeps {
  db: Db
  env: Env
  /** Injectable clock so tests can pin "today". */
  now?: () => Date
}

export type AppEnv = { Variables: TimezoneVariables }

/** Builds the app without starting a server, so tests can call `app.request()` directly. */
export const createApp = ({ db, env, now }: AppDeps) => {
  const app = new Hono<AppEnv>().basePath('/api')

  if (env.NODE_ENV !== 'test') app.use(logger())
  app.use(secureHeaders())
  app.use(timezone(now))

  app.get('/health', async (c) => {
    try {
      await pingDb(db)
      return c.json({ status: 'ok', database: 'up' })
    } catch {
      return c.json({ status: 'degraded', database: 'down' }, 503)
    }
  })

  app.onError(errorHandler)
  app.notFound(notFoundHandler)
  return app
}

export type App = ReturnType<typeof createApp>
