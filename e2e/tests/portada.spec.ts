import { expect, type Page, test } from '@playwright/test'
import { createProject } from './project'

/** Sin placa de video, la casa tarda en armarse. */
const LIVE = { timeout: 180_000 }

test.slow()

const hero = (page: Page) => page.locator('#inicio')
const preferences = (page: Page) => page.evaluate(() => localStorage.getItem('viewer-preferences'))

async function openHouse(page: Page) {
  await page.getByRole('button', { name: 'Girar esta casa en 3D' }).click()
  await expect(hero(page)).toHaveAttribute('data-stage', 'live', LIVE)
}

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
  await page.getByRole('button', { name: 'Volver' }).click()
  await expect(page.getByRole('button', { name: 'Volver' })).toHaveCount(0)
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

test('sin 3D queda la foto y ningún botón que no ande', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null
  })
  await page.goto('/')
  await expect(page.getByLabel('Nombre del proyecto')).toBeVisible()
  await expect(hero(page)).toHaveAttribute('data-stage', 'photo')
  await expect(page.getByRole('button', { name: 'Girar esta casa en 3D' })).toHaveCount(0)
  await expect(hero(page).locator('img')).toBeVisible()
})
