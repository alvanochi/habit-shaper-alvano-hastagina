import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.test.ts'],
      reporter: ['text-summary', 'text'],
      // A floor just under today's numbers: coverage may not silently drop.
      thresholds: { lines: 95, statements: 95, functions: 95, branches: 85 },
    },
  },
})
