import { Hono } from 'hono'
import { logger } from 'hono/logger'
import { secureHeaders } from 'hono/secure-headers'
import type { Env } from './config/env.ts'
import { pingDb, type Db } from './db/client.ts'
import type { AuthVariables } from './middleware/auth.ts'
import { errorHandler, notFoundHandler } from './middleware/error-handler.ts'
import { timezone, type TimezoneVariables } from './middleware/timezone.ts'
import { createUserRepository, type UserRepository } from './modules/auth/auth.repository.ts'
import { authRoutes } from './modules/auth/auth.routes.ts'
import { createAuthService } from './modules/auth/auth.service.ts'
import { createGoalRepository, type GoalRepository } from './modules/goals/goal.repository.ts'
import { goalRoutes } from './modules/goals/goal.routes.ts'
import { createGoalService } from './modules/goals/goal.service.ts'
import { createHabitRepository, type HabitRepository } from './modules/habits/habit.repository.ts'
import { habitRoutes } from './modules/habits/habit.routes.ts'
import { createHabitService } from './modules/habits/habit.service.ts'

export interface AppDeps {
  db: Db
  env: Env
  /** Injectable clock so tests can pin "today". */
  now?: () => Date
  /** Repository overrides for HTTP tests that should not need MySQL. */
  repositories?: { users?: UserRepository; habits?: HabitRepository; goals?: GoalRepository }
}

export type AppEnv = { Variables: TimezoneVariables }
/** Routes behind requireAuth also see the authenticated userId. */
export type AuthedEnv = { Variables: TimezoneVariables & AuthVariables }

/** Builds the app without starting a server, so tests can call `app.request()` directly. */
export const createApp = ({ db, env, now, repositories = {} }: AppDeps) => {
  const users = repositories.users ?? createUserRepository(db)
  const habits = repositories.habits ?? createHabitRepository(db)
  const goals = repositories.goals ?? createGoalRepository(db)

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

  app.route('/auth', authRoutes({ auth: createAuthService(users), env }))
  app.route('/habits', habitRoutes({ habits: createHabitService(habits), env }))
  app.route('/goals', goalRoutes({ goals: createGoalService(goals, habits), env }))

  app.onError(errorHandler)
  app.notFound(notFoundHandler)
  return app
}

export type App = ReturnType<typeof createApp>
