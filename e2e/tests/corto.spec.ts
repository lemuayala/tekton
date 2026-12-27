import { test } from '@playwright/test'
// Baja la portada y cuenta cuándo y por qué se apaga el 3D.
for (const paso of [60, 400]) test(`corto ${paso}`, async ({ page }) => {
  test.setTimeout(170_000)
  const t0 = Date.now(); const s = () => ((Date.now() - t0) / 1000).toFixed(1)
  page.on('console', (m) => { if (!/BVH|deprecated/.test(m.text())) console.log(`@${s()} ${m.type()} ${m.text().slice(0, 700)}`) })
  page.on('pageerror', (e) => console.log(`@${s()} PAGEERROR ${e.stack?.slice(0, 700)}`))
  await page.addInitScript(() => {
    Reflect.deleteProperty(window, 'requestIdleCallback')
    let n = 0; (function f() { n++; requestAnimationFrame(f) })(); setInterval(() => { (window as any).__fps = n; n = 0 }, 1000)
  })
  await page.goto('/')
  await page.waitForFunction(() => ['live', 'failed'].includes(document.querySelector('#inicio')?.getAttribute('data-stage') ?? ''), null, { timeout: 100_000 })
  const st = () => page.evaluate(() => { const c = document.querySelector<HTMLCanvasElement>('#inicio canvas'); return `${document.querySelector('#inicio')?.getAttribute('data-stage')} ${c?.width}x${c?.height} fps ${(window as any).__fps}` })
  console.log(`@${s()} ESTADO`, await st())
  for (let i = 0; i <= 100; i++) {
    await page.locator('#inicio').evaluate((el, k) => window.scrollTo({ top: (el.clientHeight - (el.firstElementChild as HTMLElement).clientHeight) * k, behavior: 'instant' }), i / 100)
    await page.waitForTimeout(paso)
    if (i % 10 === 0) console.log(`@${s()} ${i}%`, await st())
  }
  const jpg = (await page.screenshot({ type: 'jpeg', quality: 60, scale: 'css' })).toString('base64')
  for (let i = 0; i < jpg.length; i += 6000) console.log(`@@IMG corto${paso} ${jpg.slice(i, i + 6000)}`)
})
