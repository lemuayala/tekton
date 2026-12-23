/** Lo mínimo que leemos de un nodo de Pascal. La escena llega de la base, del editor o de la IA: nada se da por hecho. */
export interface SceneNodeLike {
  id: string
  type: string
  parentId?: string | null
  [key: string]: unknown
}

export type SceneNodes = Readonly<Record<string, SceneNodeLike>>

export function findSite(nodes: SceneNodes): SceneNodeLike | undefined {
  return Object.values(nodes).find((n) => n.type === 'site')
}

export function isPoint(value: unknown): value is [number, number] {
  return Array.isArray(value) && value.length >= 2 && Number.isFinite(value[0]) && Number.isFinite(value[1])
}
