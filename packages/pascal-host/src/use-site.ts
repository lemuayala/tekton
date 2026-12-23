import { type AnyNodeId, useScene } from '@pascal-app/core'
import {
  findSite,
  hasLawn,
  type LotChange,
  lawnChanges,
  lotPatch,
  type NodeChanges,
  refreshLawn,
  type SceneNodeLike,
  type SceneNodes,
} from '@tekton/scene'

const sceneNodes = () => useScene.getState().nodes as unknown as SceneNodes

function apply(changes: NodeChanges | null): void {
  if (!changes) return
  useScene.getState().applyNodeChanges({
    delete: changes.remove as AnyNodeId[],
    create: changes.create.map((node) => ({ node: node as never, parentId: node.parentId as AnyNodeId })),
  })
}

export const useHasLawn = (): boolean => useScene((s) => hasLawn(s.nodes as unknown as SceneNodes))

export const setLawn = (wanted: boolean): void => apply(lawnChanges(sceneNodes(), wanted))

export function useSite(): SceneNodeLike | undefined {
  return useScene((s) => findSite(s.nodes as unknown as SceneNodes))
}

/** Cambia el lote en la escena: entra en el historial de deshacer y en el autoguardado, como cualquier edición. */
export function changeLot(change: LotChange): void {
  const { nodes, updateNode } = useScene.getState()
  const site = findSite(nodes as unknown as SceneNodes)
  if (!site) return
  updateNode(site.id as AnyNodeId, lotPatch(site, change) as never)
  apply(refreshLawn(sceneNodes()))
}
