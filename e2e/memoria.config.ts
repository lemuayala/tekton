import { defineConfig, devices } from '@playwright/test'
const { defaultBrowserType: _, ...phone } = devices['iPhone 14 Pro Max']
const gl = ['--enable-unsafe-swiftshader', '--enable-precise-memory-info']
export default defineConfig({
  testDir: './tests', testMatch: ['memoria.spec.ts', 'video.spec.ts', 'corto.spec.ts', 'tramo.spec.ts'], workers: 1, reporter: 'list',
  use: { ...phone, deviceScaleFactor: process.env.PARTE ? 2 : phone.deviceScaleFactor, baseURL: 'http://localhost:3103', locale: 'es-AR', colorScheme: 'dark' },
  projects: [
    { name: 'webkit', use: { browserName: 'webkit' } },
    { name: 'gl', use: { browserName: 'chromium', launchOptions: { args: gl } } },
    { name: 'gpu', use: { browserName: 'chromium', channel: 'chromium', launchOptions: { args: [...gl, '--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan', '--use-vulkan=swiftshader', '--ignore-gpu-blocklist'] } } },
  ],
  webServer: { command: 'node --env-file=edition-web.env node_modules/next/dist/bin/next start --port 3103', cwd: '../apps/web', url: 'http://localhost:3103' },
})
