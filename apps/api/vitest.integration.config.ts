import { defineConfig } from 'vitest/config'

// Integration tests talk to a real MySQL (see test/setup.ts). They share one database,
// so files run one after another.
export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 60_000,
  },
})
