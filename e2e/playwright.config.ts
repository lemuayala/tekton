import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { defineConfig, devices } from '@playwright/test'

const PORT = 3101
const isCI = Boolean(process.env.CI)

// Playwright vuelve a leer este archivo en cada worker: la carpeta se crea una sola vez y se hereda por entorno.
process.env.TEKTON_DATA_DIR ??= mkdtempSync(join(tmpdir(), 'tekton-e2e-'))

/** Corre contra el build de producción (`pnpm build` antes) y con una base temporal: nunca toca proyectos reales. */
export default defineConfig({
  testDir: './tests',
  timeout: isCI ? 240_000 : 90_000,
  expect: { timeout: isCI ? 30_000 : 15_000 },
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  // En CI no hay placa de video: dos escenas 3D a la vez se ahogan entre sí.
  workers: isCI ? 1 : 2,
  reporter: isCI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: 'es-AR',
    colorScheme: 'dark',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'escritorio',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
        // En Windows, el Edge instalado (firmado); en CI, el Chromium de Playwright.
        ...(process.platform === 'win32' && !isCI ? { channel: 'msedge' } : {}),
        // Sin placa de video, WebGL por software.
        launchOptions: { args: ['--enable-unsafe-swiftshader'] },
      },
    },
  ],
  webServer: {
    command: `node node_modules/next/dist/bin/next start --port ${PORT}`,
    cwd: '../apps/web',
    url: `http://localhost:${PORT}`,
    env: { TEKTON_DATA_DIR: process.env.TEKTON_DATA_DIR },
    reuseExistingServer: false,
  },
})
