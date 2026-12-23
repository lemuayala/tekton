import type { McpServer } from '@modelcontextprotocol/server'
import type { SceneOperations } from '@pascal-app/mcp/operations'
import { persistencePayload, publishLiveSceneSnapshot } from '@pascal-app/mcp/tools/live-sync'
import { GeoPoint, sunPosition } from '@tekton/domain'
import {
  findSite,
  LotChange,
  lawnChanges,
  lotPatch,
  type NodeChanges,
  Pool,
  poolChanges,
  readLot,
  refreshLawn,
  type SceneNodes,
  Surroundings,
  sunReport,
  surroundingsChanges,
} from '@tekton/scene'
import { z } from 'zod'
import { SURVEY_GUIDE } from './guide'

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
  const edits = {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: false,
  }

  function patch({ remove, create }: NodeChanges) {
    operations.applyPatch([
      ...remove.map((id) => ({ op: 'delete', id })),
      ...create.map((node) => ({ op: 'create', node, parentId: node.parentId })),
    ] as never)
  }

  async function apply(source: string, changes: NodeChanges) {
    patch(changes)
    const lawn = refreshLawn(nodes())
    if (lawn) patch(lawn)
    return persistencePayload(await publishLiveSceneSnapshot(operations, source))
  }

  server.registerTool(
    'get_guide',
    {
      title: 'Guía para relevar un lote',
      description:
        'Leela antes de dibujar desde fotos, un croquis o un mapa: cómo orientar el lote, medir en fotos, en qué orden construir y qué preguntar.',
      inputSchema: z.object({}),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async () => ({ content: [{ type: 'text' as const, text: SURVEY_GUIDE }] }),
  )

  server.registerPrompt(
    'relevar_lote',
    {
      title: 'Dibujar mi lote desde fotos',
      description: 'Guía a la IA para pasar tus fotos, croquis y medidas a la maqueta.',
    },
    async () => ({
      messages: [{ role: 'user' as const, content: { type: 'text' as const, text: SURVEY_GUIDE } }],
    }),
  )

  server.registerTool(
    'sun_position',
    {
      title: 'Dónde estaba el sol',
      description:
        'Rumbo y altura del sol en una fecha y hora. Sirve para deducir la orientación del lote con las sombras de una foto. Usa la ubicación del lote o la que mandes.',
      inputSchema: z.object({
        dateTime: z.iso
          .datetime({ offset: true })
          .describe('Fecha y hora con huso. Argentina es -03:00: "2025-09-21T12:23:00-03:00".'),
        location: GeoPoint.optional(),
      }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ dateTime, location }) => {
      const site = findSite(nodes())
      const place = location ?? (site ? readLot(site).location : null)
      if (!place) return failure('no_location', 'Falta la ubicación: mandala acá o cargala con set_lot.')
      const { azimuthDeg, elevationDeg } = sunPosition(new Date(dateTime), place)
      return answer({
        azimuthDeg: round(azimuthDeg),
        elevationDeg: round(elevationDeg),
        aboveHorizon: elevationDeg > 0,
      })
    },
  )

  server.registerTool(
    'set_surroundings',
    {
      title: 'Dibujar los terrenos vecinos',
      description:
        'Desnivel y muro de contención o medianero de cada lado, vistos desde la calle. Reemplaza lo que esta herramienta dibujó antes en ese lado; null lo saca. Los muros cuentan como sombra en analyze_sun. Cargá antes las medidas con set_lot.',
      inputSchema: Surroundings,
      annotations: { ...edits, idempotentHint: true },
    },
    async (input) => {
      const changes = surroundingsChanges(nodes(), input)
      if (!changes) return noSite()
      const saved = await apply('set_surroundings', changes)
      return answer({ nodes: changes.create.map(({ id, type, name }) => ({ id, type, name })), ...saved })
    },
  )

  server.registerTool(
    'set_lawn',
    {
      title: 'Poner pasto en el lote',
      description:
        'Cubre todo el lote de pasto, con hueco en las piletas; se rehace solo al cambiar el lote o agregar una pileta. enabled false lo saca.',
      inputSchema: z.object({ enabled: z.boolean().default(true) }),
      annotations: { ...edits, idempotentHint: true },
    },
    async ({ enabled }) => {
      const changes = lawnChanges(nodes(), enabled)
      if (!changes) return noSite()
      patch(changes)
      return answer({
        enabled,
        ...persistencePayload(await publishLiveSceneSnapshot(operations, 'set_lawn')),
      })
    },
  )

  server.registerTool(
    'add_pool',
    {
      title: 'Agregar una pileta',
      description: 'Pileta enterrada rectangular. Responde si entra en el lote (insideLot).',
      inputSchema: Pool,
      annotations: edits,
    },
    async (input) => {
      const pool = poolChanges(nodes(), input)
      if (!pool) return noSite()
      const saved = await apply('add_pool', pool)
      return answer({ id: pool.id, insideLot: pool.insideLot, ...saved })
    },
  )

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
      const lawn = refreshLawn(nodes())
      if (lawn) patch(lawn)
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
