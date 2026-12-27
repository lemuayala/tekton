import { mkdirSync, writeFileSync } from 'node:fs'
import { test } from '@playwright/test'
// Un tramo del recorrido, cuadro por cuadro. PARTE 0 a 7 baja la página; la 8 mueve la casa al final.
const LAST = Number(process.env.TRAMOS), PART = Number(process.env.PARTE), PER = 456 / LAST, TOTAL = 456
test('tramo', async ({ page }) => {
  test.setTimeout(1_000_000)
  mkdirSync('/tmp/cuadros', { recursive: true })
  page.on('console', (m) => { if (/tekton\]/.test(m.text())) console.log(m.text()) })
  await page.addInitScript(() => {
    Reflect.deleteProperty(window, 'requestIdleCallback')
    const read = WebGL2RenderingContext.prototype.getParameter
    WebGL2RenderingContext.prototype.getParameter = function (n: number) { return n === 7937 || n === 37446 ? 'Apple GPU' : read.call(this, n) }
  })
  await page.goto('/')
  await page.waitForFunction(() => ['live', 'failed'].includes(document.querySelector('#inicio')?.getAttribute('data-stage') ?? ''), null, { timeout: 400_000 })
  const stage = () => page.locator('#inicio').getAttribute('data-stage')
  console.log('estado', await stage())
  let n = 0; const t0 = Date.now()
  const beat = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 60)))))
  const snap = async () => { await beat(); writeFileSync(`/tmp/cuadros/${String(n++).padStart(4, '0')}.jpg`, await page.screenshot({ type: 'jpeg', quality: 90, scale: 'device', timeout: 100_000 })) }
  const go = (i: number) => page.locator('#inicio').evaluate((s, share) => { const b = s.firstElementChild as HTMLElement; window.scrollTo({ top: (s.clientHeight - b.clientHeight) * share, behavior: 'instant' }) }, (11.2 * i) / TOTAL / 11.6)
  const first = PART * PER
  for (let i = Math.max(0, first - 24); i <= first; i++) { await go(Math.min(i, TOTAL)); await beat() }
  await page.waitForTimeout(first ? 5000 : 4000)
  if (PART === 0) for (let i = 0; i < 18; i++) await snap()
  if (PART < LAST) for (let i = 1; i <= PER; i++) { await go(first + i); await snap(); if (i % 20 === 0) console.log(i, Math.round((Date.now() - t0) / 1000), 's') }
  else for (const [name, frames] of [['Girar a la derecha', 26], ['Girar a la derecha', 30], ['Acercar', 30]] as const) {
    await page.getByRole('button', { name }).click({ timeout: 60_000 }); for (let i = 0; i < frames; i++) await snap()
  }
  console.log('cuadros', n, 'termina', await stage())
})
