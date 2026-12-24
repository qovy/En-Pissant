import { defineConfig } from 'vitest/config'

// Bot matches are slow and use every core, so they run apart from the quick tests.
export default defineConfig({ test: { include: ['tests/strength/*.test.ts'], maxConcurrency: 4, fileParallelism: false } })
