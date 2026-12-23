import { expect, type Page, test } from '@playwright/test'
import { createProject, drawRoom } from './project'

async function countWalls(page: Page, id: string): Promise<number> {
  const res = await page.request.get(`/api/scenes/${id}`)
  const scene = (await res.json()) as { graph: { nodes: Record<string, { type: string }> } }
  return Object.values(scene.graph.nodes).filter((n) => n.type === 'wall').length
}

test('dibujo un ambiente, se guarda solo y sigue ahí al recargar', async ({ page }) => {
  const brokenAssets: string[] = []
  page.on('response', (r) => {
    if (r.status() >= 400 && r.url().includes('localhost')) brokenAssets.push(`${r.status()} ${r.url()}`)
  })

  const id = await createProject(page, 'Casa e2e')
  await expect(page).toHaveTitle('Casa e2e · Tekton')
  await expect(page.locator('canvas').first()).toBeVisible()
  await page.getByRole('link', { name: 'Diseñar' }).click()
  expect(await countWalls(page, id)).toBe(0)
  await expect(page.getByText('Ambientes', { exact: true })).toBeVisible() // español argentino, no el de Pascal
  await drawRoom(page)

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
