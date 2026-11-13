import { defineConfig } from 'drizzle-kit'

// `generate` only diffs the schema file, so no database connection is needed here.
export default defineConfig({
  dialect: 'mysql',
  schema: './src/db/schema.ts',
  out: './drizzle',
})
