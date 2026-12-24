import { defineConfig } from 'vitest/config'

// Bot matches are slow and use every core, so they run apart from the quick tests.
export default defineConfig({
  plugins: [{ name: 'no-packed-puzzles', resolveId: (id) => (id === 'virtual:puzzles' ? id : undefined), load: (id) => (id === 'virtual:puzzles' ? 'export default null' : undefined) }],
  test: { include: ['tests/strength/*.test.ts'], maxConcurrency: 4, fileParallelism: false },
})
