import { defineConfig, devices } from '@playwright/test'
import base, { WEB_PORT, webEdition } from './playwright.config'

/** La portada en WebKit, con las medidas de un iPhone. Necesita `playwright install webkit` y `build:web`. */
export default defineConfig({
  ...base,
  projects: [
    {
      name: 'iphone',
      testMatch: ['iphone.spec.ts'],
      use: { ...devices['iPhone 15'], baseURL: `http://localhost:${WEB_PORT}` },
    },
  ],
  webServer: webEdition,
})
