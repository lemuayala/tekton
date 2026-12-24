import { defineConfig, devices } from '@playwright/test'
export default defineConfig({
  testDir: './tests',
  testMatch: ['ver.spec.ts'],
  timeout: 600_000,
  workers: 1,
  reporter: 'list',
  use: { baseURL: 'http://localhost:3103', locale: 'es-AR', colorScheme: 'dark' },
  projects: [{ name: 'iphone', use: { ...devices['iPhone 15'] } }],
  webServer: {
    command: 'node --env-file=edition-web.env node_modules/next/dist/bin/next start --port 3103',
    cwd: '../apps/web',
    url: 'http://localhost:3103',
  },
})
