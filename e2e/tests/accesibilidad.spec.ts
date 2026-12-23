import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test('las pantallas propias no tienen fallas graves de accesibilidad', async ({ page }) => {
  const res = await page.request.post('/api/scenes', { data: { name: 'Accesible' } })
  const { id } = (await res.json()) as { id: string }

  for (const path of ['/', `/proyecto/${id}/lote`, `/proyecto/${id}/sol`, `/proyecto/${id}/llevar`]) {
    await page.goto(path)
    const { violations } = await new AxeBuilder({ page }).analyze()
    const serious = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
    expect(serious.map((v) => `${path}: ${v.id} → ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([])
  }
})
