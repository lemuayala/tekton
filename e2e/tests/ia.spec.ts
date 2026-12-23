import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, test } from '@playwright/test'
import { createProject } from './project'

/** Se conecta como cualquier tercero: con el cliente de consola de la guía (docs/conectar-ia.md). */
function runAsAi(baseURL: string, steps: [string, object?][]): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = execFile(
      process.execPath,
      [join(import.meta.dirname, '../../scripts/mcp.mjs'), '--run', '-'],
      { env: { ...process.env, TEKTON_MCP_URL: `${baseURL}/api/mcp` }, maxBuffer: 8 * 1024 * 1024 },
      (error, stdout, stderr) => (error ? reject(new Error(`${stdout}\n${stderr}`)) : resolve(stdout)),
    )
    child.stdin?.end(JSON.stringify(steps))
  })
}

test('la IA y la persona trabajan sobre la misma casa abierta', async ({ page, baseURL }) => {
  const id = await createProject(page, 'Casa con IA')
  const frontage = page.getByLabel('Frente', { exact: true }).first()
  await expect(frontage).toHaveValue('30')

  // La IA carga el lote y construye: aparece sin recargar.
  await runAsAi(baseURL ?? '', [
    ['load_scene', { id }],
    ['set_lot', { location: { lat: -24.2, lng: -65.3 }, frontageM: 12, depthM: 30, frontBearingDeg: 180 }],
    ['create_room', { name: 'Living', polygon: [[-4, -3], [3, -3], [3, 3], [-4, 3]] }], // biome-ignore format: un rectángulo
  ])
  await expect(frontage).toHaveValue('12')
  await expect(page.getByRole('button', { name: 'S, Sur', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  // La persona corrige una medida: se guarda sin conflicto y la IA la ve, con el living todavía ahí.
  await frontage.fill('14,5')
  await frontage.press('Enter')
  const stored = async () => {
    const scene = await (await page.request.get(`/api/scenes/${id}`)).json()
    const nodes = Object.values(scene.graph.nodes) as { type: string }[]
    return nodes.filter((n) => n.type === 'wall').length
  }
  await expect
    .poll(async () => await runAsAi(baseURL ?? '', [['load_scene', { id }], ['get_lot']]))
    .toContain('"frontageM":14.5')
  expect(await stored()).toBe(4)

  // El sol sale de esos datos: en el hemisferio sur, el fondo que mira al norte es el lado de más horas.
  await page.getByRole('link', { name: 'Sol', exact: true }).click()
  await expect(page.getByTestId('sun-facades').getByRole('listitem').nth(2)).toContainText('Norte')
  await expect(page.getByTestId('sun-facades').getByRole('listitem').nth(2)).toContainText('10,5 h')

  await page.getByRole('link', { name: 'Llevar al arquitecto' }).click()
  for (const [label, signature] of [
    ['Planta en PDF', '%PDF'],
    ['Modelo IFC', 'ISO-10303-21'],
    ['Maqueta GLB', 'glTF'],
  ] as const) {
    const download = page.waitForEvent('download')
    await page.getByRole('button', { name: `Descargar ${label}` }).click()
    const file = await readFile(await (await download).path())
    expect(file.subarray(0, 64).toString('latin1')).toContain(signature)
    if (signature.startsWith('ISO')) expect(file.toString('utf8')).toMatch(/IFCWALL/)
  }
})
