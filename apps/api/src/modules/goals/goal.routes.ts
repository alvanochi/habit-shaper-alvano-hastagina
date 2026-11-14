import { Hono } from 'hono'
import { createGoalSchema, idParamSchema, updateGoalSchema } from '@habit-shaper/shared'
import type { AuthedEnv } from '../../app.ts'
import type { Env } from '../../config/env.ts'
import { validate } from '../../lib/validate.ts'
import { requireAuth } from '../../middleware/auth.ts'
import type { GoalService } from './goal.service.ts'

export const goalRoutes = ({ goals, env }: { goals: GoalService; env: Env }) =>
  new Hono<AuthedEnv>()
    .use(requireAuth(env))

    .get('/', async (c) => c.json({ goals: await goals.list(c.get('userId'), c.get('today')) }))

    .post('/', validate('json', createGoalSchema), async (c) => {
      const goal = await goals.create(c.get('userId'), c.req.valid('json'), c.get('today'))
      return c.json({ goal }, 201)
    })

    .patch(
      '/:id',
      validate('param', idParamSchema),
      validate('json', updateGoalSchema),
      async (c) => {
        const { id } = c.req.valid('param')
        const goal = await goals.update(c.get('userId'), id, c.req.valid('json'), c.get('today'))
        return c.json({ goal })
      },
    )

    .delete('/:id', validate('param', idParamSchema), async (c) => {
      await goals.remove(c.get('userId'), c.req.valid('param').id)
      return c.body(null, 204)
    })
