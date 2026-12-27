import { writeFileSync } from 'node:fs'
import { test, type Page } from '@playwright/test'
// Graba el recorrido cuadro por cuadro.
const FPS = 24
test('video', async ({ page }) => {
  test.setTimeout(1_000_000)
  await page.addInitScript(() => { Reflect.deleteProperty(window, 'requestIdleCallback') })
  await page.goto('/')
  await page.waitForFunction(() => ['live', 'failed'].includes(document.querySelector('#inicio')?.getAttribute('data-stage') ?? ''), null, { timeout: 200_000 })
  console.log('video:', await page.locator('#inicio').getAttribute('data-stage'), await page.locator('#inicio canvas').evaluate((c: HTMLCanvasElement) => `${c.width}x${c.height}`))
  await page.waitForTimeout(3000)
  let n = 0; const t0 = Date.now()
  const snap = async () => { writeFileSync(`/tmp/cuadros/${String(n++).padStart(4, '0')}.jpg`, await page.screenshot({ type: 'jpeg', quality: 88, scale: 'device' })) }
  const go = (at: number) => page.locator('#inicio').evaluate((s, share) => { const b = s.firstElementChild as HTMLElement; window.scrollTo({ top: (s.clientHeight - b.clientHeight) * share, behavior: 'instant' }) }, at / 11.6)
  for (let i = 0; i < 18; i++) await snap()
  const TOTAL = FPS * 19
  for (let i = 1; i <= TOTAL; i++) { await go((11.2 * i) / TOTAL); await page.waitForTimeout(90); await snap(); if (i % 60 === 0) console.log('cuadro', i, Math.round((Date.now() - t0) / 1000), 's') }
  await page.waitForTimeout(1500)
  for (const [button, frames] of [['Girar a la derecha', 26], ['Girar a la derecha', 26], ['Acercar', 26]] as const) {
    await page.getByRole('button', { name: button }).click()
    for (let i = 0; i < frames; i++) await snap()
  }
  console.log('cuadros', n)
})
