import { expect, test } from '@playwright/test'
import { createProject } from './project'

// Clave inventada de packages/assistant/testing/fake-claude.ts.
const TEST_KEY = 'sk-ant-prueba-local-0000'
const PIXEL =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='

test('chatear con la IA adentro de Tekton', async ({ page }) => {
  const id = await createProject(page, 'Casa con chat')
  await page.goto(`/proyecto/${id}?paso=ia`)

  const key = page.getByLabel('Clave de Claude')
  await key.fill('sk-ant-equivocada-1234')
  await page.getByRole('button', { name: 'Guardar clave' }).click()
  await expect(page.getByRole('alert').filter({ hasText: 'no aceptó la clave' })).toBeVisible()
  await key.fill(TEST_KEY)
  await page.getByRole('button', { name: 'Guardar clave' }).click()

  const message = page.getByLabel('Mensaje para Claude')
  const log = page.getByRole('log', { name: 'Charla con Claude' })
  await message.fill('Haceme un living')
  await page.getByTestId('chat-photos').setInputFiles({
    name: 'croquis.png',
    mimeType: 'image/png',
    buffer: Buffer.from(PIXEL, 'base64'),
  })
  await expect(page.getByRole('img', { name: 'croquis.png' })).toBeVisible()
  await message.press('Enter')
  await expect(log).toContainText('Listo, ya está el living.')
  await expect(log).toContainText('1 foto')
  await expect(message).toHaveValue('')

  const walls = async () => {
    const scene = await (await page.request.get(`/api/scenes/${id}`)).json()
    return Object.values(scene.graph.nodes as Record<string, { type: string }>).filter(
      (n) => n.type === 'wall',
    ).length
  }
  expect(await walls()).toBe(4)

  // La charla sobrevive a recargar y la clave no vuelve al navegador.
  await page.reload()
  await expect(log).toContainText('Listo, ya está el living.')
  expect(await (await page.request.get('/api/assistant-key')).json()).toEqual({ configured: true })

  // Frenar antes de una respuesta completa devuelve lo escrito, para mandarlo de nuevo.
  await message.fill('Andá despacio')
  await page.getByRole('button', { name: 'Mandar' }).click()
  await expect(log).toContainText('Voy pensando')
  await page.getByRole('button', { name: 'Frenar' }).click()
  await expect(message).toHaveValue('Andá despacio')

  await page.getByRole('button', { name: 'Chat nuevo' }).click()
  await page.getByRole('button', { name: 'Borrar charla' }).click()
  await expect(page.getByText('Pedile algo a Claude')).toBeVisible()
  expect(await walls()).toBe(4)
})

test('otra página web no puede usar el chat', async ({ request }) => {
  const headers = { origin: 'https://ejemplo.com' }
  const chat = await request.post('/api/chat/x', { headers, data: { text: 'hola' } })
  const key = await request.put('/api/assistant-key', { headers, data: { key: TEST_KEY } })
  expect([chat.status(), key.status()]).toEqual([403, 403])
})

test('otra página web no puede leer las casas', async ({ request }) => {
  const headers = { origin: 'https://ejemplo.com' }
  expect((await request.get('/api/scenes', { headers })).status()).toBe(403)
  expect((await request.get('/', { headers })).status()).toBe(403)
})
