import { fileURLToPath } from 'node:url'
import { migrate } from 'drizzle-orm/mysql2/migrator'
import type { Db } from './client.ts'

const migrationsFolder = fileURLToPath(new URL('../../drizzle', import.meta.url))

/** Applies pending SQL migrations. Safe on every boot: applied ones are tracked in __drizzle_migrations. */
export const runMigrations = async (db: Db): Promise<void> => {
  await migrate(db, { migrationsFolder })
}
