import { serve } from '@hono/node-server'
import { createApp } from './app.ts'
import { loadEnv } from './config/env.ts'
import { createDb, waitForDb } from './db/client.ts'
import { runMigrations } from './db/migrate.ts'

const env = loadEnv()
const { db, pool } = createDb(env)

await waitForDb(db)
await runMigrations(db)
console.info('Database ready, migrations applied.')

const server = serve({ fetch: createApp({ db, env }).fetch, port: env.PORT }, (info) => {
  console.info(`API listening on http://localhost:${info.port}/api`)
})

const shutdown = (signal: string) => {
  console.info(`${signal} received, shutting down.`)
  server.close(() => {
    void pool.end().finally(() => process.exit(0))
  })
}
process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT', () => shutdown('SIGINT'))
