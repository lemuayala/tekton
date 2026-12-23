import { createTerrainField, encodeTerrainField } from '@pascal-app/core'
import { type GeoPoint, GeoPoint as GeoPointSchema } from '@tekton/domain'
import { z } from 'zod'
import { isPoint, type SceneNodeLike } from './nodes'
import { dot, edgeAt, mod360, planAngleDeg, type Ring, signedArea, straighten } from './plan'

const RAD = Math.PI / 180
const metres = z.number().positive().max(500)
const setback = z.number().min(0).max(100)
const slope = z.number().min(-50).max(50)

/** Lo que se puede cambiar del lote. Todo opcional: solo se toca lo que viene. */
export const LotChange = z
  .object({
    location: GeoPointSchema.optional().describe('Latitud y longitud en grados decimales (WGS84).'),
    place: z
      .string()
      .trim()
      .max(160)
      .optional()
      .describe('Dónde queda, en palabras: barrio o localidad, municipio, provincia y país.'),
    frontageM: metres
      .optional()
      .describe('Frente del lote en metros (lado de la calle). Va junto con depthM.'),
    depthM: metres.optional().describe('Fondo del lote en metros. Va junto con frontageM.'),
    polygon: z
      .array(z.tuple([z.number().min(-1000).max(1000), z.number().min(-1000).max(1000)]))
      .min(3)
      .max(64)
      .optional()
      .describe(
        'Solo para lotes irregulares: esquinas [x, z] en metros (x a la derecha, z hacia abajo del plano). El primer lado (punto 0 a punto 1) es el frente.',
      ),
    frontBearingDeg: z
      .number()
      .min(0)
      .lt(360)
      .optional()
      .describe(
        'Hacia dónde mira el frente, parado en el lote mirando a la calle: 0 norte, 90 este, 180 sur, 270 oeste.',
      ),
    setbacks: z
      .object({ front: setback, rear: setback, side: setback })
      .optional()
      .describe('Retiros en metros: franja donde no se puede construir.'),
    slope: z
      .object({
        toRearM: slope.describe('Cuánto sube el terreno del frente al fondo, en metros (negativo si baja).'),
        toRightM: slope.describe('Cuánto sube de izquierda a derecha, mirando el lote desde la calle.'),
      })
      .optional()
      .describe('Desnivel parejo. Reemplaza el terreno esculpido.'),
  })
  .refine((c) => (c.frontageM === undefined) === (c.depthM === undefined), {
    message: 'El frente y el fondo van juntos',
  })
  .refine((c) => !(c.polygon && c.frontageM !== undefined), {
    message: 'Usá frente y fondo, o las esquinas: no las dos cosas',
  })
  .refine((c) => !c.polygon || Math.abs(signedArea(c.polygon)) > 1, {
    message: 'Las esquinas no encierran un lote',
  })
export type LotChange = z.infer<typeof LotChange>

export interface LotState {
  location: GeoPoint | null
  place: string
  frontageM: number
  depthM: number
  areaM2: number
  rectangular: boolean
  frontBearingDeg: number
  /** Falso mientras nadie cargó hacia dónde mira el frente: el 0 de arriba es solo el valor inicial. */
  orientationSet: boolean
  setbacks: { front: number; rear: number; side: number }
  slope: { toRearM: number; toRightM: number }
  polygon: Ring
  frontEdge: number
  northRotationRad: number
}

const DEFAULT_RING: Ring = [
  [-15, -15],
  [15, -15],
  [15, 15],
  [-15, 15],
]

function ringOf(site: SceneNodeLike): Ring {
  const points = (site.polygon as { points?: unknown } | undefined)?.points
  return Array.isArray(points) && points.length >= 3 && points.every(isPoint) ? points : DEFAULT_RING
}

function locationOf(site: SceneNodeLike): GeoPoint | null {
  const origin = (site.parcel as { originLngLat?: unknown } | undefined)?.originLngLat
  if (isPoint(origin)) return { lat: origin[1], lng: origin[0] }
  const parsed = GeoPointSchema.safeParse((site.dossier as { point?: unknown } | undefined)?.point)
  return parsed.success ? { lat: parsed.data.lat, lng: parsed.data.lng } : null
}

function placeOf(site: SceneNodeLike): string {
  const address = (site.dossier as { address?: { formatted?: unknown } } | undefined)?.address
  return typeof address?.formatted === 'string' ? address.formatted : ''
}

const number = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) ? value : 0)

/** Cuánto avanza el lote desde el frente hacia el fondo. */
function depthFrom(ring: Ring, frontEdge: number): number {
  const edge = edgeAt(ring, frontEdge)
  if (!edge) return 0
  return Math.max(...ring.map((p) => -dot([p[0] - edge.a[0], p[1] - edge.a[1]], edge.outward)))
}

/** Lee el lote del nodo `site` de Pascal. */
export function readLot(site: SceneNodeLike): LotState {
  const drawn = ringOf(site)
  const stored = site.frontEdge
  const { ring: polygon, frontEdge } = straighten(
    drawn,
    typeof stored === 'number' && stored < drawn.length ? stored : 0,
  )
  const edge = edgeAt(polygon, frontEdge)
  const frontageM = edge?.lengthM ?? 0
  const depthM = depthFrom(polygon, frontEdge)
  const areaM2 = Math.abs(signedArea(polygon))
  const northRotationRad = number(site.northRotation)
  const yards = site.setbacks as Record<string, unknown> | undefined
  const tekton = (site.metadata as { tekton?: { slope?: Record<string, unknown> } } | undefined)?.tekton
  return {
    location: locationOf(site),
    place: placeOf(site),
    frontageM,
    depthM,
    areaM2,
    rectangular: polygon.length === 4 && Math.abs(areaM2 - frontageM * depthM) < 0.01 * areaM2,
    frontBearingDeg: mod360(planAngleDeg(edge?.outward ?? [0, -1]) - northRotationRad / RAD),
    orientationSet: typeof site.northRotation === 'number',
    setbacks: { front: number(yards?.front), rear: number(yards?.rear), side: number(yards?.side) },
    slope: { toRearM: number(tekton?.slope?.toRearM), toRightM: number(tekton?.slope?.toRightM) },
    polygon,
    frontEdge,
    northRotationRad,
  }
}

/** Terreno en plano inclinado: 0 en la esquina delantera izquierda (vista desde la calle). */
function slopedTerrain(ring: Ring, frontEdge: number, value: { toRearM: number; toRightM: number }) {
  const edge = edgeAt(ring, frontEdge)
  if (!edge || (value.toRearM === 0 && value.toRightM === 0)) return undefined
  const xs = ring.map((p) => p[0])
  const zs = ring.map((p) => p[1])
  const minX = Math.min(...xs)
  const minZ = Math.min(...zs)
  const spanX = Math.max(...xs) - minX
  const spanZ = Math.max(...zs) - minZ
  const spacing = Math.max(0.5, Math.max(spanX, spanZ) / 126)
  const cols = Math.ceil(spanX / spacing) + 3
  const rows = Math.ceil(spanZ / spacing) + 3
  const field = createTerrainField({ origin: [minX - spacing, minZ - spacing], spacing, cols, rows })
  const depth = depthFrom(ring, frontEdge)
  // Mirando desde la calle hacia adentro, la derecha es la dirección "hacia adentro" girada 90° en sentido horario.
  const inward = [-edge.outward[0], -edge.outward[1]] as const
  const right = [-inward[1], inward[0]] as const
  const along = ring.map((p) => dot(p, right))
  const left = Math.min(...along)
  const width = Math.max(...along) - left
  const heights = Int16Array.from({ length: cols * rows }, (_, i) => {
    const x = minX - spacing + (i % cols) * spacing
    const z = minZ - spacing + Math.floor(i / cols) * spacing
    const toRear = clamp01(dot([x - edge.a[0], z - edge.a[1]], inward) / depth)
    const toRight = clamp01((dot([x, z], right) - left) / width)
    return Math.round((toRear * value.toRearM + toRight * value.toRightM) / field.step)
  })
  return encodeTerrainField({ ...field, heights })
}

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v))

/** Traduce un cambio del lote a los campos del nodo `site`, conservando lo demás. */
export function lotPatch(site: SceneNodeLike, input: LotChange, now = new Date()): Record<string, unknown> {
  const change = LotChange.parse(input)
  const current = readLot(site)
  const patch: Record<string, unknown> = {}
  let ring = current.polygon
  let frontEdge = current.frontEdge

  if (change.frontageM !== undefined && change.depthM !== undefined) {
    const w = change.frontageM / 2
    const d = change.depthM / 2
    ring = [
      [-w, -d],
      [w, -d],
      [w, d],
      [-w, d],
    ]
  } else if (change.polygon) {
    ring = change.polygon
  }
  const reshaped = ring !== current.polygon
  if (reshaped) {
    frontEdge = 0
  }

  // Al cambiar la forma, el frente tiene que seguir mirando al mismo rumbo.
  const keeps = reshaped && current.orientationSet
  const bearing = change.frontBearingDeg ?? (keeps ? current.frontBearingDeg : undefined)
  const edge = edgeAt(ring, frontEdge)
  if (bearing !== undefined && edge) {
    patch.northRotation = mod360(planAngleDeg(edge.outward) - bearing) * RAD
  }
  if (bearing !== undefined || reshaped) {
    // Van juntos: el número de lado solo vale para esta lista de esquinas.
    patch.frontEdge = frontEdge
    patch.polygon = { type: 'polygon', points: ring }
  }

  if (change.location || change.place !== undefined) {
    patch.dossier = {
      ...((site.dossier as object | undefined) ?? { sections: {} }),
      provider: 'tekton',
      asOf: now.toISOString(),
      ...(change.location ? { point: { ...change.location, source: 'manual' } } : {}),
      ...(change.place === undefined ? {} : { address: { formatted: change.place } }),
    }
    if (change.location && site.parcel) patch.parcel = undefined
  }
  if (change.setbacks) {
    patch.setbacks = change.setbacks
    patch.setbacksSource = 'manual'
  }
  const slopeValue = change.slope ?? current.slope
  const sloped = slopeValue.toRearM !== 0 || slopeValue.toRightM !== 0
  if (change.slope || (reshaped && sloped)) {
    patch.terrain = slopedTerrain(ring, frontEdge, slopeValue)
    const metadata = (site.metadata as Record<string, unknown> | undefined) ?? {}
    patch.metadata = {
      ...metadata,
      tekton: { ...(metadata.tekton as object | undefined), slope: slopeValue },
    }
  }
  return patch
}
