import { readFile } from 'node:fs/promises'
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { createProject, drawRoom } from './project'

test('la casa queda en el navegador y viaja en una copia', async ({ page }) => {
  const blocked: string[] = []
  const sent: string[] = []
  const hosts = new Set<string>()
  page.on('console', (m) => {
    if (/Content Security Policy|Failed to load material/.test(m.text())) blocked.push(m.text())
  })
  page.on('request', (r) => {
    if (r.url().startsWith('http')) hosts.add(new URL(r.url()).host)
    if (r.method() !== 'GET') sent.push(`${r.method()} ${r.url()}`)
  })

  const id = await createProject(page, 'Casa web')
  // El primero es el del lote; el otro, el del retiro.
  const front = page.getByLabel(/^Frente/).first()
  const state = page.getByTestId('save-state')
  await expect(page.getByTestId('tekton-panel')).toBeVisible()
  await expect(page).toHaveTitle('Casa web · Tekton')
  await front.fill('17')
  await front.press('Tab')
  await expect(state).toHaveAttribute('data-status', 'saved')

  await page.getByRole('link', { name: 'Diseñar' }).click()
  await drawRoom(page)
  await expect(state).not.toHaveAttribute('data-status', 'saved')
  await expect(state).toHaveAttribute('data-status', 'saved')

  // Sigue ahí al recargar, y se descarga entera.
  await page.goto(`/proyecto/${id}?paso=llevar`)
  const button = page.getByRole('button', { name: 'Descargar Copia de Tekton' })
  await expect(button).toBeVisible()
  await expect(page.locator('canvas').first()).toBeVisible()
  await page.waitForTimeout(3000)
  const [download] = await Promise.all([page.waitForEvent('download'), button.click()])
  expect(download.suggestedFilename()).toBe('casa-web.tekton.json')
  const file = await download.path()
  const copy = JSON.parse(await readFile(file, 'utf8'))
  expect(copy.name).toBe('Casa web')
  const walls = Object.values(copy.graph.nodes as Record<string, { type: string }>).filter(
    (node) => node.type === 'wall',
  )
  expect(walls.length).toBeGreaterThanOrEqual(4)

  // El catálogo y los materiales vienen de afuera: la política de seguridad los tiene que dejar pasar.
  for (const panel of ['Objetos', 'Pintar']) {
    await page.getByRole('button', { name: panel, exact: true }).click()
    await page.waitForLoadState('networkidle')
  }

  const broken = await page
    .locator('img')
    .evaluateAll((images: HTMLImageElement[]) =>
      images.filter((i) => i.complete && i.src && !i.naturalWidth).map((i) => i.src),
    )
  expect(broken).toEqual([])

  // La IA no está en esta edición, y se explica por qué.
  await page.getByRole('link', { name: 'Tu IA' }).click()
  await expect(page.getByText('La IA está en la versión para tu computadora')).toBeVisible()
  await expect(page.getByLabel('Clave de Claude')).toHaveCount(0)

  // Borrar y volver a abrir desde la copia.
  await page.goto('/')
  await page.getByRole('button', { name: 'Borrar Casa web' }).click()
  await page.getByRole('button', { name: 'Borrar para siempre' }).click()
  await expect(page.getByText('Todavía no hay proyectos')).toBeVisible()
  await page.getByLabel('Abrir una copia').setInputFiles({
    name: 'otra.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{}'),
  })
  await expect(page.getByText('no es una copia de Tekton')).toBeVisible()
  await page.getByLabel('Abrir una copia').setInputFiles(file)
  await page.waitForURL(/\/proyecto\//)
  await page.getByRole('link', { name: 'Mi lote' }).click()
  await expect(front).toHaveValue('17')

  expect([...new Set(blocked.map((text) => text.slice(0, 160)))]).toEqual([])
  expect(sent).toEqual([])
  const allowed = [
    'localhost:3103',
    'editor.pascal.app',
    'cdn.pascal.app',
    'byrpxoiotywskoojsrzd.supabase.co',
    'api.iconify.design',
    'www.gstatic.com',
    'cdn.jsdelivr.net',
  ]
  expect([...hosts].filter((host) => !allowed.includes(host))).toEqual([])
})

test('la portada web lleva a empezar y es accesible', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle('Tekton · Diseñá tu casa en tu propio terreno')
  await page.getByRole('link', { name: 'Empezar mi casa' }).click()
  await expect(page.getByLabel('Nombre del proyecto')).toBeInViewport()
  await expect(page.getByText('Todavía no hay proyectos')).toBeVisible()
  // Recorre la página: las fotos se piden recién al acercarse.
  for (const photo of await page.locator('main img').all()) {
    await photo.scrollIntoViewIfNeeded()
    await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
  }
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([])
})

test('no se publica nada del servidor local', async ({ request }) => {
  for (const path of ['/api/scenes', '/api/scenes/x', '/api/chat/x', '/api/assistant-key', '/api/mcp']) {
    expect([path, (await request.get(path)).status()]).toEqual([path, 404])
    expect([path, (await request.post(path, { data: {} })).status()]).toEqual([path, 404])
  }
  const { 'content-security-policy': policy, 'x-content-type-options': sniff } = (
    await request.get('/')
  ).headers()
  expect(policy).toContain("frame-ancestors 'none'")
  expect(sniff).toBe('nosniff')
})
