import { type AnyNodeId, useScene } from '@pascal-app/core'
import { findSite, type LotChange, lotPatch, type SceneNodeLike, type SceneNodes } from '@tekton/scene'

export function useSite(): SceneNodeLike | undefined {
  return useScene((s) => findSite(s.nodes as unknown as SceneNodes))
}

/** Cambia el lote en la escena: entra en el historial de deshacer y en el autoguardado, como cualquier edición. */
export function changeLot(change: LotChange): void {
  const { nodes, updateNode } = useScene.getState()
  const site = findSite(nodes as unknown as SceneNodes)
  if (site) updateNode(site.id as AnyNodeId, lotPatch(site, change) as never)
}
