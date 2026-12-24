import { expect, type Page, test } from '@playwright/test'

const END = 10.8
const LINGER = 0.8
const SIZES = { compu: [1100, 688], celular: [390, 780], ancha: [1600, 983], parada: [760, 1520] } as const
const PARTS = {
  uno: [3.2, 3.6, 4],
  dos: [5.7, 6.9, 7.7],
  tres: [8.2, 8.8],
  cuatro: [9.7, 10.8],
  fija1: [2.2, 3.8],
  fija2: [5.75, 8.7],
  fija3: [10.1],
} as const

async function shoot(page: Page, name: string, t0: number, quality = 72) {
  const jpg = await page.screenshot({ type: 'jpeg', quality, timeout: 200_000 })
  console.log(`[${Math.round((Date.now() - t0) / 1000)}s] foto ${name}`)
  const text = jpg.toString('base64')
  for (let i = 0; i < text.length; i += 6000) console.log(`@@IMG ${name} ${text.slice(i, i + 6000)}`)
}

for (const [size, [width, height]] of Object.entries(SIZES)) {
  for (const [part, moments] of Object.entries(PARTS)) {
    test(`toma ${size} ${part}`, async ({ page }) => {
      test.setTimeout(1_100_000)
      const t0 = Date.now()
      await page.setViewportSize({ width, height })
      await page.addInitScript(() =>
        localStorage.setItem(
          'viewer-preferences',
          JSON.stringify({ state: { shadows: true, renderQuality: 'low' }, version: 0 }),
        ),
      )
      const log = new Set<string>()
      page.on('console', (m) => log.add(`${m.type()} ${m.text()}`.slice(0, 300)))
      page.on('pageerror', (e) => log.add(`PAGEERROR ${e.stack}`))
      try {
        await page.goto('/')
        await page.waitForLoadState('networkidle')
        await page.getByRole('button', { name: 'Ir directo a la casa en 3D' }).click()
        await expect(page.locator('#inicio')).toHaveAttribute('data-stage', 'live', { timeout: 500_000 })
        console.log('viva', Math.round((Date.now() - t0) / 1000))
        for (const at of moments) {
          await page.locator('#inicio').evaluate(
            (section, share) => {
              const box = section.firstElementChild as HTMLElement
              window.scrollTo({ top: (section.clientHeight - box.clientHeight) * share, behavior: 'instant' })
            },
            at / (END + LINGER),
          )
          await page.waitForTimeout(22_000)
          if (part.startsWith('fija')) {
            await page.addStyleTag({
              content:
                '#inicio > div > *:not(:has(canvas)), header { visibility: hidden !important } #inicio > div > * * { visibility: inherit } [data-escena] { display: none !important }',
            })
            await page.waitForTimeout(500)
          }
          await shoot(
            page,
            `${size}-${at.toFixed(2).padStart(5, '0')}`,
            t0,
            part.startsWith('fija') ? 94 : 72,
          )
        }
      } finally {
        console.log([...log].join('\n'))
      }
    })
  }
  test(`resto ${size}`, async ({ page }) => {
    test.setTimeout(300_000)
    const t0 = Date.now()
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    const top = await page.locator('#inicio').evaluate((section) => section.clientHeight - 68)
    const all = await page.evaluate(() => document.documentElement.scrollHeight)
    let i = 0
    for (let y = top - height * 0.4; y < all - height * 0.5; y += height * 0.62) {
      await page.evaluate((to) => window.scrollTo({ top: to, behavior: 'instant' }), y)
      await page.waitForTimeout(1500)
      await shoot(page, `resto-${size}-${String(i++).padStart(2, '0')}`, t0)
    }
  })
}

for (const size of ['compu', 'celular'] as const) {
  test(`fotos ${size}`, async ({ page }) => {
    test.setTimeout(300_000)
    const t0 = Date.now()
    const [width, height] = SIZES[size]
    await page.setViewportSize({ width, height })
    await page.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = () => null
    })
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    for (const at of [0, 1.6, 2.6, 3.5, 5.3, 6.9, 7.8, 8.7, 9.9, 10.8]) {
      await page.locator('#inicio').evaluate(
        (section, share) => {
          const box = section.firstElementChild as HTMLElement
          window.scrollTo({ top: (section.clientHeight - box.clientHeight) * share, behavior: 'instant' })
        },
        at / (END + LINGER),
      )
      await page.waitForTimeout(2500)
      await shoot(page, `fotos-${size}-${at.toFixed(2).padStart(5, '0')}`, t0)
    }
  })
}
