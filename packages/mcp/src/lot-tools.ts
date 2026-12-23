import type { McpServer } from '@modelcontextprotocol/server'
import type { SceneOperations } from '@pascal-app/mcp/operations'
import { persistencePayload, publishLiveSceneSnapshot } from '@pascal-app/mcp/tools/live-sync'
import { findSite, LotChange, lotPatch, readLot, type SceneNodes, sunReport } from '@tekton/scene'
import { z } from 'zod'

const answer = (payload: object) => ({ content: [{ type: 'text' as const, text: JSON.stringify(payload) }] })

const failure = (code: string, message: string) => ({
  isError: true,
  ...answer({ code, error: message }),
})

const noSite = () => failure('no_site', 'La escena no tiene lote. Cargá un proyecto con load_scene.')

const round = (n: number) => Math.round(n * 100) / 100

function lotSummary(nodes: SceneNodes) {
  const site = findSite(nodes)
  if (!site) return null
  const { polygon, northRotationRad: _, ...lot } = readLot(site)
  return {
    ...lot,
    frontageM: round(lot.frontageM),
    depthM: round(lot.depthM),
    areaM2: round(lot.areaM2),
    frontBearingDeg: round(lot.frontBearingDeg),
    corners: polygon,
    missing: [...(lot.location ? [] : ['location']), ...(lot.orientationSet ? [] : ['frontBearingDeg'])],
  }
}

/** Herramientas propias de Tekton. Las de construir son las de Pascal y no se repiten acá. */
export function registerLotTools(server: McpServer, operations: SceneOperations): void {
  const nodes = () => operations.getNodes() as unknown as SceneNodes

  server.registerTool(
    'get_lot',
    {
      title: 'Leer el lote',
      description:
        'Medidas, ubicación, orientación del frente, retiros y desnivel del lote, en metros y grados. "missing" dice qué falta cargar.',
      inputSchema: z.object({}),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async () => {
      const lot = lotSummary(nodes())
      return lot ? answer(lot) : noSite()
    },
  )

  server.registerTool(
    'set_lot',
    {
      title: 'Cargar el lote',
      description:
        'Carga o corrige datos del lote. Mandá solo lo que cambia. No mueve lo construido: después de achicar el lote revisá con verify_scene.',
      inputSchema: LotChange,
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async (change) => {
      const site = findSite(nodes())
      if (!site) return noSite()
      operations.updateNode(site.id as never, lotPatch(site, change) as never)
      const persistence = await publishLiveSceneSnapshot(operations, 'set_lot')
      return answer({ lot: lotSummary(nodes()), ...persistencePayload(persistence) })
    },
  )

  server.registerTool(
    'analyze_sun',
    {
      title: 'Analizar el sol',
      description:
        'Horas de sol directo en invierno (día más corto), equinoccio y verano: por lado del lote y por zona libre (frente/medio/fondo × izquierda/centro/derecha, visto desde la calle), con la sombra de lo construido. Necesita la ubicación y hacia dónde mira el frente.',
      inputSchema: z.object({}),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async () => {
      if (!findSite(nodes())) return noSite()
      const report = sunReport(nodes())
      return report
        ? answer(report)
        : failure(
            'lot_incomplete',
            'Falta la ubicación del lote o hacia dónde mira el frente. Pedí el dato y cargalo con set_lot.',
          )
    },
  )
}
