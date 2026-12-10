import { defineConfig } from '@playwright/test'
/* Runs against the production build with the locally installed Chrome (no browser download). */
export default defineConfig({
  testDir: 'tests',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  workers: 4,
  reporter: [['list']],
  outputDir: 'node_modules/.cache/pw-results',
  use: { baseURL: 'http://127.0.0.1:4317', channel: 'chrome', headless: true },
  webServer: { command: 'npm run build && npx vite preview --host 127.0.0.1 --port 4317 --strictPort', url: 'http://127.0.0.1:4317', reuseExistingServer: false, timeout: 120_000 },
})
