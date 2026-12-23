import { getLevelElevations } from '@pascal-app/core'
import type { Obstacle, PlanPoint } from '@tekton/domain'
import { isPoint, type SceneNodeLike, type SceneNodes } from './nodes'
import type { Ring } from './plan'

const DEFAULT_WALL_M = 2.6
const DEFAULT_FENCE_M = 1.8

interface Placement {
  toSite: (p: PlanPoint) => PlanPoint
  baseM: number
  levelHeightM: number
}

function ancestor(nodes: SceneNodes, node: SceneNodeLike, type: string): SceneNodeLike | undefined {
  let current: SceneNodeLike | undefined = node
  for (let depth = 0; current && depth < 32; depth++) {
    if (current.type === type) return current
    current = current.parentId ? nodes[current.parentId] : undefined
  }
  return undefined
}

/** Pasa de coordenadas del nivel a coordenadas del lote: posición y giro del edificio, y altura del piso. */
function placementOf(nodes: SceneNodes, elevations: ReturnType<typeof getLevelElevations>) {
  return (node: SceneNodeLike): Placement => {
    const level = ancestor(nodes, node, 'level')
    const building = ancestor(nodes, node, 'building')
    const [px, py, pz] = triple(building?.position)
    const angle = triple(building?.rotation)[1]
    const cos = Math.cos(angle)
    const sin = Math.sin(angle)
    const elevation = level ? elevations.get(level.id) : undefined
    return {
      toSite: ([x, z]) => [px + x * cos + z * sin, pz - x * sin + z * cos],
      baseM: py + (elevation?.baseY ?? 0),
      levelHeightM: elevation?.height ?? DEFAULT_WALL_M,
    }
  }
}

function triple(value: unknown): [number, number, number] {
  return Array.isArray(value) && value.length === 3 && value.every((n) => Number.isFinite(n))
    ? (value as [number, number, number])
    : [0, 0, 0]
}

const height = (value: unknown, fallback: number): number =>
  typeof value === 'number' && value > 0 ? value : fallback

/** Pasto, sendas y patios: están afuera, no cubren el lote. */
const isFlatwork = (node: SceneNodeLike): boolean =>
  typeof node.metadata === 'object' && node.metadata !== null && 'flatwork' in node.metadata

export interface BuiltScene {
  /** Muros y cercos, que son los que tapan el sol. */
  obstacles: Obstacle[]
  /** Superficies cubiertas o con piso: ahí no hay patio que medir. */
  footprints: Ring[]
}

/** Lo construido, en coordenadas del lote. No incluye techos, árboles ni muebles. */
export function readBuilt(nodes: SceneNodes): BuiltScene {
  const place = placementOf(nodes, getLevelElevations(nodes as never))
  const obstacles: Obstacle[] = []
  const footprints: Ring[] = []
  for (const node of Object.values(nodes)) {
    if (node.visible === false || isFlatwork(node)) continue
    if ((node.type === 'wall' || node.type === 'fence') && isPoint(node.start) && isPoint(node.end)) {
      const { toSite, baseM, levelHeightM } = place(node)
      const topM = baseM + height(node.height, node.type === 'wall' ? levelHeightM : DEFAULT_FENCE_M)
      obstacles.push({ a: toSite(node.start), b: toSite(node.end), bottomM: baseM, topM })
    }
    if ((node.type === 'slab' || node.type === 'zone') && Array.isArray(node.polygon)) {
      const ring = node.polygon.filter(isPoint)
      if (ring.length >= 3) footprints.push(ring.map(place(node).toSite))
    }
  }
  return { obstacles, footprints }
}
