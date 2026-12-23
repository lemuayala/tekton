import type { PlanPoint } from '@tekton/domain'
import { GRASS, groundFloor, type NodeChanges } from './ground'
import { readLot } from './lot'
import { findSite, isPoint, type SceneNodes } from './nodes'
import { contains } from './plan'

const LAWN_ID = 'slab_tekton_pasto'
/** Apenas arriba del suelo y abajo del piso de los ambientes, que lo tapa. */
const LAWN_M = 0.02

export const hasLawn = (nodes: SceneNodes): boolean => LAWN_ID in nodes

/** Cubre todo el lote de pasto, con hueco en las piletas. Repetirlo lo rehace con las medidas de ahora. */
export function lawnChanges(nodes: SceneNodes, wanted = true): NodeChanges | null {
  const site = findSite(nodes)
  const ground = groundFloor(nodes)
  if (!site || !ground) return null
  const remove = hasLawn(nodes) ? [LAWN_ID] : []
  if (!wanted) return { remove, create: [] }
  const polygon = readLot(site).polygon.map(ground.toLevel)
  const holes = Object.values(nodes)
    .filter((n) => n.type === 'slab' && n.recessed === true && n.parentId === ground.id)
    .map((n) => (Array.isArray(n.polygon) ? n.polygon.filter(isPoint) : []) as PlanPoint[])
    .filter((ring) => ring.length >= 3 && ring.every((p) => contains(polygon, p)))
  return {
    remove,
    create: [
      {
        object: 'node',
        id: LAWN_ID,
        type: 'slab',
        parentId: ground.id,
        visible: true,
        name: 'Pasto',
        polygon,
        holes,
        elevation: LAWN_M,
        thickness: LAWN_M,
        slots: { surface: GRASS, side: GRASS },
        // Marca de Pascal para lo que cubre el suelo de afuera: no es un piso de la casa.
        metadata: { flatwork: 'lawn' },
      },
    ],
  }
}

/** Después de cambiar el lote o una pileta: rehace el pasto si ya había. */
export const refreshLawn = (nodes: SceneNodes): NodeChanges | null =>
  hasLawn(nodes) ? lawnChanges(nodes) : null
