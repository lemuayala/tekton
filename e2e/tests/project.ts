import type { Page } from '@playwright/test'

/** Crea un proyecto desde la portada, como lo haría el dueño, y devuelve su id. */
export async function createProject(page: Page, name: string): Promise<string> {
  await page.goto('/')
  await page.getByLabel('Nombre del proyecto').fill(name)
  await page.getByRole('button', { name: 'Empezar un proyecto' }).click()
  await page.waitForURL(/\/proyecto\/[^/]+$/)
  return new URL(page.url()).pathname.split('/').at(-1) ?? ''
}
