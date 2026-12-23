import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test('las pantallas propias no tienen fallas graves de accesibilidad', async ({ page }) => {
  const res = await page.request.post('/api/scenes', { data: { name: 'Accesible' } })
  const { id } = (await res.json()) as { id: string }

  for (const path of [
    '/',
    ...['lote', 'sol', 'ia', 'llevar'].map((step) => `/proyecto/${id}?paso=${step}`),
  ]) {
    await page.goto(path)
    if (path !== '/') await expect(page.getByTestId('tekton-panel')).toBeVisible()
    // El resto de la pantalla es el editor de Pascal: acá se cuida lo que escribimos nosotros.
    const axe = new AxeBuilder({ page })
    if (path !== '/') axe.include('header').include('[data-testid="tekton-panel"]')
    const { violations } = await axe.analyze()
    const serious = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
    expect(serious.map((v) => `${path}: ${v.id} → ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([])
  }
})
