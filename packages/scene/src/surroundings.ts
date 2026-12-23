import type { PlanPoint } from '@tekton/domain'
import { z } from 'zod'
import { readLot } from './lot'
import { findSite, type SceneNodeLike, type SceneNodes } from './nodes'
import { contains, dot, type Edge, edgeAt, type Ring } from './plan'

const SIDES = ['front', 'rear', 'left', 'right'] as const
export type LotSide = (typeof SIDES)[number]

/** Franja de terreno vecino que se dibuja: alcanza para entender el desnivel sin tapar la escena. */
const STRIP_M = 6

/**
 * Luz entre el terreno vecino y el muro. Pascal estira hasta 6 cm el borde de una losa hacia un muro cercano y apoya el
 * muro sobre ella: sin esta luz lo sube (o lo hunde) al terreno vecino, y con él los techos que lo tocan.
 */
const WALL_GAP_M = 0.08

const Neighbor = z.object({
  levelM: z
    .number()
    .min(-20)
    .max(20)
    .describe(
      'Altura del suelo vecino respecto del lote, en metros: 2.5 si está más arriba, -2.5 si está más abajo.',
    ),
  wallHeightM: z
    .number()
    .min(0)
    .max(12)
    .optional()
    .describe(
      'Alto del muro del límite, medido desde el suelo del lote. Sin este dato: hasta el suelo vecino si está más arriba; sin muro si está igual o más abajo.',
    ),
  wallThicknessM: z.number().min(0.05).max(2).default(0.3),
})

const side = Neighbor.nullable().optional()
export const Surroundings = z
  .object({ front: side, rear: side, left: side, right: side })
  .refine((s) => SIDES.some((k) => s[k] !== undefined), { message: 'Indicá al menos un lado' })
export type Surroundings = z.input<typeof Surroundings>

export const Pool = z.object({
  center: z.tuple([z.number(), z.number()]).describe('Centro [x, z] en metros, en el plano del lote.'),
  size: z
    .tuple([z.number().positive().max(60), z.number().positive().max(60)])
    .describe('Medida interior [en x, en z] en metros.'),
  depthM: z.number().min(0.2).max(6).default(1.4),
  name: z.string().min(1).max(80).default('Pileta'),
})
export type Pool = z.input<typeof Pool>

export interface NodeChanges {
  remove: string[]
  create: SceneNodeLike[]
}

/** La planta baja y cómo pasar un punto del lote a sus coordenadas. */
function groundFloor(nodes: SceneNodes) {
  const levels = Object.values(nodes).filter(
    (n) => n.type === 'level' && (n.metadata as { role?: string } | undefined)?.role !== 'roof',
  )
  const order = (n: SceneNodeLike) => (typeof n.level === 'number' ? n.level : 0)
  const level = levels.find((n) => order(n) === 0) ?? levels.sort((a, b) => order(a) - order(b))[0]
  if (!level) return null
  const building = level.parentId ? nodes[level.parentId] : undefined
  const [px = 0, , pz = 0] = (building?.position as number[] | undefined) ?? []
  const angle = (building?.rotation as number[] | undefined)?.[1] ?? 0
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const toLevel = ([x, z]: PlanPoint): PlanPoint => [
    (x - px) * cos - (z - pz) * sin,
    (x - px) * sin + (z - pz) * cos,
  ]
  return { id: level.id, toLevel }
}

/** El borde del lote que corresponde a cada lado, visto desde la calle. */
function edgeOf(ring: Ring, frontEdge: number, which: LotSide): Edge | null {
  const front = edgeAt(ring, frontEdge)
  if (!front) return null
  const [ox, oz] = front.outward
  const towards: Record<LotSide, PlanPoint> = {
    front: [ox, oz],
    rear: [-ox, -oz],
    // Mirando hacia adentro (−outward), la derecha es esa dirección girada 90° en sentido horario.
    right: [oz, -ox],
    left: [-oz, ox],
  }
  const edges = ring.map((_, i) => edgeAt(ring, i)).filter((e): e is Edge => e !== null)
  return edges.reduce<Edge | null>(
    (best, e) =>
      !best || dot(e.outward, towards[which]) > dot(best.outward, towards[which]) + 1e-9 ? e : best,
    null,
  )
}

const shift = (p: PlanPoint, dir: PlanPoint, by: number): PlanPoint => [
  p[0] + dir[0] * by,
  p[1] + dir[1] * by,
]

const LABEL: Record<LotSide, string> = {
  front: 'del frente',
  rear: 'del fondo',
  left: 'de la izquierda',
  right: 'de la derecha',
}

/** Dibuja los terrenos vecinos y sus muros. Repetirlo reemplaza lo anterior de ese lado; `null` lo saca. */
export function surroundingsChanges(nodes: SceneNodes, input: Surroundings): NodeChanges | null {
  const value = Surroundings.parse(input)
  const site = findSite(nodes)
  const ground = groundFloor(nodes)
  if (!site || !ground) return null
  const { polygon, frontEdge } = readLot(site)
  const changes: NodeChanges = { remove: [], create: [] }
  for (const which of SIDES) {
    const neighbor = value[which]
    if (neighbor === undefined) continue
    const slabId = `slab_tekton_vecino_${which}`
    const wallId = `wall_tekton_vecino_${which}`
    changes.remove.push(...[slabId, wallId].filter((id) => nodes[id]))
    const edge = edgeOf(polygon, frontEdge, which)
    if (!neighbor || !edge) continue
    const { levelM, wallThicknessM } = neighbor
    const wallHeightM = neighbor.wallHeightM ?? Math.max(0, levelM)
    const base = { object: 'node', parentId: ground.id, visible: true }
    // El muro de un vecino más alto es de él: va afuera. El que sostiene nuestro suelo va adentro.
    const outside = levelM > 0
    if (levelM !== 0) {
      const from = wallHeightM > 0 ? (outside ? wallThicknessM : 0) + WALL_GAP_M : 0
      changes.create.push({
        ...base,
        id: slabId,
        type: 'slab',
        name: `Terreno vecino ${LABEL[which]}`,
        polygon: [
          shift(edge.a, edge.outward, from),
          shift(edge.b, edge.outward, from),
          shift(edge.b, edge.outward, from + STRIP_M),
          shift(edge.a, edge.outward, from + STRIP_M),
        ].map(ground.toLevel),
        holes: [],
        elevation: levelM,
        thickness: outside ? levelM : 0.05,
        recessed: !outside,
      })
    }
    if (wallHeightM > 0) {
      const offset = (outside ? wallThicknessM : -wallThicknessM) / 2
      changes.create.push({
        ...base,
        id: wallId,
        type: 'wall',
        name: `Muro ${LABEL[which]}`,
        start: ground.toLevel(shift(edge.a, edge.outward, offset)),
        end: ground.toLevel(shift(edge.b, edge.outward, offset)),
        height: wallHeightM,
        thickness: wallThicknessM,
      })
    }
  }
  return changes
}

/** Una pileta enterrada, con los bordes paralelos al plano. */
export function poolChanges(
  nodes: SceneNodes,
  input: Pool,
): (NodeChanges & { id: string; insideLot: boolean }) | null {
  const { center, size, depthM, name } = Pool.parse(input)
  const site = findSite(nodes)
  const ground = groundFloor(nodes)
  if (!site || !ground) return null
  const [w, d] = [size[0] / 2, size[1] / 2]
  const ring: Ring = [
    [center[0] - w, center[1] - d],
    [center[0] + w, center[1] - d],
    [center[0] + w, center[1] + d],
    [center[0] - w, center[1] + d],
  ]
  const lot = readLot(site).polygon
  let n = 1
  while (nodes[`slab_tekton_pileta_${n}`]) n++
  const id = `slab_tekton_pileta_${n}`
  return {
    id,
    insideLot: ring.every((p) => contains(lot, p)),
    remove: [],
    create: [
      {
        object: 'node',
        id,
        type: 'slab',
        parentId: ground.id,
        visible: true,
        name,
        polygon: ring.map(ground.toLevel),
        holes: [],
        elevation: -depthM,
        thickness: 0.05,
        recessed: true,
      },
    ],
  }
}
