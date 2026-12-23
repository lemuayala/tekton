import { expect, type Page } from '@playwright/test'

/** Crea un proyecto desde la portada, como lo haría el dueño, y devuelve su id. */
export async function createProject(page: Page, name: string): Promise<string> {
  await page.goto('/')
  await page.getByLabel('Nombre del proyecto').fill(name)
  await page.getByRole('button', { name: 'Empezar un proyecto' }).click()
  await page.waitForURL(/\/proyecto\/[^/]+$/)
  return new URL(page.url()).pathname.split('/').at(-1) ?? ''
}

/**
 * Punto del lienzo 3D en fracciones de su tamaño. Espera a que ocupe su lugar: un canvas nace de 300×150 y recién
 * después se estira; medirlo antes manda los clics a cualquier lado.
 */
async function scenePoint(page: Page, fx: number, fy: number): Promise<[number, number]> {
  const canvas = page.locator('canvas').first()
  await expect.poll(async () => (await canvas.boundingBox())?.width ?? 0).toBeGreaterThan(400)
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

/** Con el paso Diseñar abierto, dibuja un ambiente rectangular (cuatro muros). */
export async function drawRoom(page: Page): Promise<void> {
  const rectangle = page.getByRole('button', { name: 'Rectángulo' })
  await rectangle.click()
  await expect(rectangle).toHaveAttribute('aria-pressed', 'true')
  // La herramienta se carga aparte: recién escucha el lienzo cuando aparece su ayuda.
  await expect(page.getByText('Fija una esquina y luego la opuesta')).toBeVisible()
  for (const [fx, fy] of [
    [0.4, 0.5],
    [0.2, 0.65], // a la izquierda: a la derecha está la ayuda de la herramienta
  ] as const) {
    const [x, y] = await scenePoint(page, fx, fy)
    await hoverScene(page, x, y)
    await page.mouse.click(x, y)
  }
}
