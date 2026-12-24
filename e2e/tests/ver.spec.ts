import { test } from '@playwright/test'
const END = 11.6
test('ver', async ({ page }) => {
  await page.goto('/')
  await page.waitForFunction(() => document.querySelector('#inicio')?.getAttribute('data-stage') === 'failed', null, { timeout: 300_000 })
  let n = 0
  for (const at of [0, 1.6, 3.6, 5.7, 6.9, 7.6, 8.7, 11.2, 12.5, 13.5]) {
    await page.locator('#inicio').evaluate((s, share) => {
      const box = s.firstElementChild as HTMLElement
      window.scrollTo({ top: (s.clientHeight - box.clientHeight) * share, behavior: 'instant' })
    }, at / END)
    await page.waitForTimeout(3000)
    const jpg = (await page.screenshot({ type: 'jpeg', quality: 70, scale: 'css' })).toString('base64')
    for (let i = 0; i < jpg.length; i += 6000) console.log(`@@IMG ver-${n} ${jpg.slice(i, i + 6000)}`)
    n++
  }
})
