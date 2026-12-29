import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  // Spotify sign-in works on 127.0.0.1 but refuses "localhost".
  server: { host: '127.0.0.1' },
  test: { include: ['src/**/*.test.js'] },
})
