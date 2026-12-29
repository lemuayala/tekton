import { expect, type Page, test } from '@playwright/test'

/** Corre en WebKit, el motor de todos los navegadores del iPhone. */
const hero = (page: Page) => page.locator('#inicio')

/** Lo que tiene un iPhone de verdad y este WebKit no: placa de video, y falta `requestIdleCallback`. */
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    Reflect.deleteProperty(window, 'requestIdleCallback')
    Reflect.deleteProperty(window, 'cancelIdleCallback')
    const [RENDERER, UNMASKED_RENDERER] = [7937, 37446]
    const read = WebGL2RenderingContext.prototype.getParameter
    WebGL2RenderingContext.prototype.getParameter = function (name: number) {
      return name === RENDERER || name === UNMASKED_RENDERER ? 'Apple GPU' : read.call(this, name)
    }
  })
})

async function expectWholePage(page: Page) {
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Diseñá tu casa en tu propio terreno.')
  await expect(page.getByLabel('Nombre del proyecto')).toBeAttached()
}

test('la portada abre y la casa se ve en 3D, sin errores', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  await expect(hero(page)).not.toHaveAttribute('data-stage', 'photo')
  await expectWholePage(page)
  // Antes de mostrarla, la portada mira el lienzo: si hubiera solo cielo, quedaría en `failed`.
  await expect(hero(page)).toHaveAttribute('data-stage', 'live', { timeout: 150_000 })
  await expectWholePage(page)
  expect(errors).toEqual([])

  // El teléfono le saca la placa de video: vuelven las fotos y la página sigue.
  await hero(page)
    .locator('canvas')
    .evaluate((canvas) => canvas.dispatchEvent(new Event('webglcontextlost')))
  await expect(hero(page)).toHaveAttribute('data-stage', 'failed')
  await expect(hero(page).locator('canvas')).toHaveCount(0)
  await expect(hero(page).locator('img').first()).toBeVisible()
  await expectWholePage(page)
})

test('si el 3D falla al arrancar, queda la página con las fotos', async ({ page }) => {
  await page.addInitScript(() => {
    // Alcanza para preguntar si hay placa y se corta al querer dibujar.
    const open = HTMLCanvasElement.prototype.getContext as (...args: unknown[]) => unknown
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: unknown[]) {
      if (this.isConnected) throw new Error('sin memoria para dibujar')
      return open.apply(this, args)
    } as typeof HTMLCanvasElement.prototype.getContext
  })
  await page.goto('/')
  await expect(hero(page)).toHaveAttribute('data-stage', 'failed')
  await expect(hero(page).locator('img').first()).toBeVisible()
  await expectWholePage(page)
})

test('si la página se cayó con el 3D a la vista, la vez siguiente no lo carga solo', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('tekton-portada-3d-2', String(Date.now())))
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Ir directo a la casa en 3D' })).toBeVisible()
  await page.waitForTimeout(4000)
  await expect(hero(page)).toHaveAttribute('data-stage', 'photo')
  await expectWholePage(page)
})
