import { test } from '@playwright/test'

test('capturas giro', async ({ page }) => {
  for (const [width, height] of [
    [1366, 620],
    [390, 620],
    [1440, 900],
  ] as const) {
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    const text = (await page.screenshot({ type: 'jpeg', quality: 72 })).toString('base64')
    for (let i = 0; i < text.length; i += 6000)
      console.log(`@@IMG bajo-${width}x${height} ${text.slice(i, i + 6000)}`)
  }
})
