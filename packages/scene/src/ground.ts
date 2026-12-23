import type { PlanPoint } from '@tekton/domain'
import type { SceneNodeLike, SceneNodes } from './nodes'

/** La biblioteca de Pascal no trae pasto: es su color más parecido al pasto natural. */
export const GRASS = 'library:preset-olive'

export interface NodeChanges {
  remove: string[]
  create: SceneNodeLike[]
}

/** La planta baja y cómo pasar un punto del lote a sus coordenadas. */
export function groundFloor(nodes: SceneNodes) {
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
