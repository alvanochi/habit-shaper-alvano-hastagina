import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
    environment: 'jsdom',
    setupFiles: ['src/test/setup.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/**/*.test.{ts,tsx}',
        'src/test/**',
        'src/main.tsx',
        'src/routeTree.gen.ts',
        // Route containers wire hooks to pages; they are covered by the browser E2E flow (e2e/).
        'src/routes/**',
      ],
      reporter: ['text-summary', 'text'],
      // A floor just under today's numbers: coverage may not silently drop.
      thresholds: { lines: 85, statements: 85, functions: 75, branches: 80 },
    },
  },
})
