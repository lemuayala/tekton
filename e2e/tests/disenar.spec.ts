import { expect, type Page, test } from '@playwright/test'

async function createProject(page: Page, name: string): Promise<string> {
  await page.goto('/')
  await page.getByLabel('Nombre del proyecto').fill(name)
  await page.getByRole('button', { name: 'Empezar un proyecto' }).click()
  await page.waitForURL(/\/proyecto\/[^/]+$/)
  return page.url().split('/').at(-1) ?? ''
}

async function countWalls(page: Page, id: string): Promise<number> {
  const res = await page.request.get(`/api/scenes/${id}`)
  const scene = (await res.json()) as { graph: { nodes: Record<string, { type: string }> } }
  return Object.values(scene.graph.nodes).filter((n) => n.type === 'wall').length
}

/**
 * Punto del lienzo 3D en fracciones de su tamaño. Espera a que ocupe su lugar: un canvas nace de 300×150 y recién
 * después se estira; medirlo antes manda los clics a cualquier lado.
 */
async function scenePoint(page: Page, fx: number, fy: number): Promise<[number, number]> {
  const canvas = page.locator('canvas').first()
  await expect.poll(async () => (await canvas.boundingBox())?.width ?? 0).toBeGreaterThan(600)
  const box = await canvas.boundingBox()
  if (!box) throw new Error('El lienzo 3D no tiene tamaño')
  return [box.x + box.width * fx, box.y + box.height * fy]
}

/** Cursor de la herramienta Rectángulo sobre la grilla (los demás íconos iguales tienen clase). */
const sceneCursor = (page: Page) => page.locator('img[src="/icons/room.webp"]:not([class])')

/**
 * Lleva el puntero a un punto de la escena y espera el cursor de la grilla. Pascal ignora el puntero mientras la cámara
 * se mueve (el encuadre inicial, por ejemplo) y sin placa de video eso tarda segundos: el cursor avisa que ya terminó.
 * Los plazos son largos por el CI: dos núcleos dibujando el 3D por software responden de a ratos.
 */
async function hoverScene(page: Page, x: number, y: number): Promise<void> {
  await expect(async () => {
    await page.mouse.move(x - 6, y)
    await page.mouse.move(x, y, { steps: 3 })
    const cursor = await sceneCursor(page).boundingBox({ timeout: 3_000 })
    expect(Math.abs((cursor?.x ?? 0) + (cursor?.width ?? 0) / 2 - x)).toBeLessThan(60)
  }).toPass({ timeout: 90_000 })
}

test('dibujo un ambiente, se guarda solo y sigue ahí al recargar', async ({ page }) => {
  const brokenAssets: string[] = []
  page.on('response', (r) => {
    if (r.status() >= 400 && r.url().includes('localhost')) brokenAssets.push(`${r.status()} ${r.url()}`)
  })

  const id = await createProject(page, 'Casa e2e')
  await expect(page.locator('canvas').first()).toBeVisible()
  // El editor abre en Construir; si no fuera así, el botón del menú lo abre (y si está abierto, lo cierra).
  const rectangle = page.getByRole('button', { name: 'Rectángulo' })
  if (!(await rectangle.isVisible())) await page.getByRole('button', { name: 'Construir' }).click()
  expect(await countWalls(page, id)).toBe(0)

  await expect(page.getByText('Ambientes', { exact: true })).toBeVisible() // español argentino, no el de Pascal
  await rectangle.click()
  await expect(rectangle).toHaveAttribute('aria-pressed', 'true')
  // La herramienta se carga aparte: recién escucha el lienzo cuando aparece su ayuda.
  await expect(page.getByText('Fija una esquina y luego la opuesta')).toBeVisible()

  for (const [fx, fy] of [
    [0.4, 0.5],
    [0.65, 0.65],
  ] as const) {
    const [x, y] = await scenePoint(page, fx, fy)
    await hoverScene(page, x, y)
    await page.mouse.click(x, y)
  }

  await expect.poll(() => countWalls(page, id), { timeout: 60_000 }).toBeGreaterThanOrEqual(4)
  await expect(page.getByTestId('save-state')).toHaveText('Guardado')

  const walls = await countWalls(page, id)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Construir' })).toBeVisible()
  await page.waitForTimeout(3000) // margen para que un autoguardado erróneo pise la escena, si existiera
  expect(await countWalls(page, id)).toBe(walls)
  expect(brokenAssets).toEqual([])
})

test('un proyecto inexistente responde 404', async ({ page }) => {
  expect((await page.goto('/proyecto/no-existe'))?.status()).toBe(404)
})
