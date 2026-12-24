import { expect, type Page, test } from '@playwright/test'
import { createProject } from './project'

/** Sin placa de video, la casa tarda en armarse. */
const LIVE = { timeout: 180_000 }

test.slow()

const hero = (page: Page) => page.locator('#inicio')
const preferences = (page: Page) => page.evaluate(() => localStorage.getItem('viewer-preferences'))

/** Pide el 3D y salta al final de la película, donde la casa queda para recorrerla. */
async function openHouse(page: Page) {
  await page.getByRole('button', { name: 'Ir directo a la casa en 3D' }).click()
  await expect(hero(page)).toHaveAttribute('data-stage', 'live', LIVE)
  await expect(hero(page)).toHaveAttribute('data-libre', 'true')
}

/** Baja la página hasta una parte del recorrido: 0 es la foto y 1 el final. */
const ride = (page: Page, share: number) =>
  hero(page).evaluate((section, part) => {
    window.scrollTo({ top: (section.clientHeight - window.innerHeight) * part, behavior: 'instant' })
  }, share)

test('la casa de la foto se recorre en 3D', async ({ page }) => {
  const problems: string[] = []
  page.on('pageerror', (e) => problems.push(e.message))
  page.on('console', (m) => {
    if (/Content Security Policy/.test(m.text())) problems.push(m.text())
  })
  await page.goto('/')
  await openHouse(page)
  await expect(hero(page).locator('canvas')).toBeVisible()

  // El dedo recorre la página aunque arrastre sobre la casa.
  const touchAction = await hero(page)
    .locator('canvas')
    .evaluate((canvas) => {
      const actions: string[] = []
      for (let e: Element | null = canvas; e; e = e.parentElement)
        actions.push(getComputedStyle(e).touchAction)
      return actions
    })
  expect(touchAction).toContain('pan-y')
  expect(touchAction).not.toContain('none')

  await page.getByLabel('Frente al').selectOption('0')
  await expect(page.getByText('Con el frente al norte, la galería mira al sur: 0 h')).toBeVisible()
  await page.getByRole('button', { name: 'Acomodar' }).click()
  await expect(page.getByLabel('Frente al')).toHaveValue('180')

  // Para arriba, la película va para atrás y la casa ya no se agarra.
  await ride(page, 0.32)
  await expect(page.getByText('Mirá pasar el día entero.')).toBeVisible()
  await expect(hero(page)).toHaveAttribute('data-libre', 'false')
  await ride(page, 0)
  await expect(page.getByText('Mirá pasar el día entero.')).toBeHidden()
  await expect(page.getByRole('link', { name: 'Empezar mi casa' })).toBeInViewport()
  expect(problems).toEqual([])
})

test('del editor a la portada y de vuelta, sin tocar la casa ni las preferencias de la persona', async ({
  page,
}) => {
  const id = await createProject(page, 'La casa de verdad')
  const front = page.getByLabel(/^Frente/).first()
  await front.fill('17')
  await front.press('Tab')
  await expect(page.getByTestId('save-state')).toHaveAttribute('data-status', 'saved')
  const saved = await preferences(page)

  await page.getByRole('link', { name: 'Tekton / La casa de verdad' }).click()
  await openHouse(page)
  expect(await preferences(page)).toBe(saved)

  await page.getByRole('link', { name: /La casa de verdad/ }).click()
  await page.waitForURL(new RegExp(id))
  await page.getByRole('link', { name: 'Mi lote' }).click()
  await expect(front).toHaveValue('17', LIVE)
})

test('sin 3D quedan las fotos y ningún botón que no ande', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null
  })
  await page.goto('/')
  await expect(page.getByLabel('Nombre del proyecto')).toBeVisible()
  await expect(hero(page)).toHaveAttribute('data-stage', 'photo')
  await expect(page.getByRole('button', { name: /en 3D/ })).toHaveCount(0)
  await expect(hero(page).locator('img').first()).toBeVisible()
  await ride(page, 0.32)
  await expect(page.getByText('Mirá pasar el día entero.')).toBeVisible()
  await ride(page, 1)
  await expect(page.getByRole('button', { name: /en 3D/ })).toHaveCount(0)
})

test('para quien pidió menos movimiento no hay película', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const size = await hero(page).evaluate((section) => section.clientHeight / window.innerHeight)
  expect(size).toBeCloseTo(1, 1)
  await expect(page.getByText('Mirá pasar el día entero.')).toBeHidden()
  await expect(page.getByText('Llevásela a tu arquitecto')).toBeVisible()
})
