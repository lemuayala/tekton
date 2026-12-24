import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { defineConfig, devices } from '@playwright/test'

const PORT = 3101
/** Una IA simulada: las pruebas nunca llaman a Claude ni gastan. */
const CLAUDE_PORT = 3102
/** La edición que se publica en internet (docs/adr/0006). */
const WEB_PORT = 3103
const WEB_TESTS = ['web.spec.ts', 'portada.spec.ts']
const IPHONE_TESTS = ['iphone.spec.ts']
const isCI = Boolean(process.env.CI)

// Playwright vuelve a leer este archivo en cada worker: la carpeta se crea una sola vez y se hereda por entorno.
process.env.TEKTON_DATA_DIR ??= mkdtempSync(join(tmpdir(), 'tekton-e2e-'))

/**
 * Sin placa de video, a 1440×900 y con sombras el CI dibuja un cuadro cada 1,6 s y Pascal casi no atiende el mouse.
 * Menos píxeles y sin sombras (una preferencia real del editor) lo dejan usable; en local se prueba todo completo.
 */
const lightScene = {
  viewport: { width: 1100, height: 640 },
  storageState: {
    cookies: [],
    origins: [PORT, WEB_PORT].map((port) => ({
      origin: `http://localhost:${port}`,
      localStorage: [
        { name: 'viewer-preferences', value: JSON.stringify({ state: { shadows: false }, version: 0 }) },
      ],
    })),
  },
}

const desktop = {
  ...devices['Desktop Chrome'],
  viewport: { width: 1440, height: 900 },
  ...(isCI ? lightScene : {}),
  // En Windows, el Edge instalado (firmado); en CI, el Chromium de Playwright.
  ...(process.platform === 'win32' && !isCI ? { channel: 'msedge' } : {}),
  // Sin placa de video, WebGL por software.
  launchOptions: { args: ['--enable-unsafe-swiftshader'] },
}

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
    { name: 'escritorio', testIgnore: [...WEB_TESTS, ...IPHONE_TESTS], use: desktop },
    { name: 'web', testMatch: WEB_TESTS, use: { ...desktop, baseURL: `http://localhost:${WEB_PORT}` } },
    // Solo en el CI: en local habría que bajar otro navegador.
    ...(isCI
      ? [
          {
            name: 'iphone',
            testMatch: IPHONE_TESTS,
            use: { ...devices['iPhone 15'], baseURL: `http://localhost:${WEB_PORT}` },
          },
        ]
      : []),
  ],
  webServer: [
    {
      command: `node ../packages/assistant/testing/fake-claude.ts ${CLAUDE_PORT}`,
      url: `http://127.0.0.1:${CLAUDE_PORT}`,
      reuseExistingServer: false,
    },
    {
      command: `node node_modules/next/dist/bin/next start --port ${PORT}`,
      cwd: '../apps/web',
      url: `http://localhost:${PORT}`,
      env: {
        TEKTON_DATA_DIR: process.env.TEKTON_DATA_DIR,
        TEKTON_CLAUDE_URL: `http://127.0.0.1:${CLAUDE_PORT}`,
      },
      reuseExistingServer: false,
    },
    {
      command: `node --env-file=edition-web.env node_modules/next/dist/bin/next start --port ${WEB_PORT}`,
      cwd: '../apps/web',
      url: `http://localhost:${WEB_PORT}`,
      reuseExistingServer: false,
    },
  ],
})
