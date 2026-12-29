import { defineConfig } from 'vitest/config'

// These tests need the emulators running: npm run emulators
export default defineConfig({ test: { include: ['tests/*.test.js'], testTimeout: 20_000, hookTimeout: 20_000 } })
