import { Hono } from 'hono'
import {
  createHabitSchema,
  habitDetailQuerySchema,
  habitLogParamsSchema,
  idParamSchema,
  updateHabitSchema,
} from '@habit-shaper/shared'
import type { AuthedEnv } from '../../app.ts'
import type { Env } from '../../config/env.ts'
import { validate } from '../../lib/validate.ts'
import { requireAuth } from '../../middleware/auth.ts'
import type { HabitService } from './habit.service.ts'

export const habitRoutes = ({ habits, env }: { habits: HabitService; env: Env }) =>
  new Hono<AuthedEnv>()
    .use(requireAuth(env))

    .get('/', async (c) => c.json({ habits: await habits.list(c.get('userId'), c.get('today')) }))

    .post('/', validate('json', createHabitSchema), async (c) => {
      const habit = await habits.create(c.get('userId'), c.req.valid('json'), c.get('today'))
      return c.json({ habit }, 201)
    })

    .get(
      '/:id',
      validate('param', idParamSchema),
      validate('query', habitDetailQuerySchema),
      async (c) => {
        const { id } = c.req.valid('param')
        const { weeks } = c.req.valid('query')
        return c.json({ habit: await habits.get(c.get('userId'), id, c.get('today'), weeks) })
      },
    )

    .patch(
      '/:id',
      validate('param', idParamSchema),
      validate('json', updateHabitSchema),
      async (c) => {
        const { id } = c.req.valid('param')
        const habit = await habits.update(c.get('userId'), id, c.req.valid('json'), c.get('today'))
        return c.json({ habit })
      },
    )

    .delete('/:id', validate('param', idParamSchema), async (c) => {
      await habits.remove(c.get('userId'), c.req.valid('param').id)
      return c.body(null, 204)
    })

    // PUT is idempotent: logging the same day twice changes nothing.
    .put('/:id/logs/:date', validate('param', habitLogParamsSchema), async (c) => {
      const { id, date } = c.req.valid('param')
      return c.json({ habit: await habits.logDay(c.get('userId'), id, date, c.get('today')) })
    })

    .delete('/:id/logs/:date', validate('param', habitLogParamsSchema), async (c) => {
      const { id, date } = c.req.valid('param')
      return c.json({ habit: await habits.unlogDay(c.get('userId'), id, date, c.get('today')) })
    })
