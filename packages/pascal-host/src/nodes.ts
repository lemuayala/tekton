import { type AnyNodeDefinition, nodeRegistry, registerNode } from '@pascal-app/core'

/** `view` solo dibuja; `edit` suma las herramientas y pesa mucho más. */
type Level = 'view' | 'edit'

let level: Level | undefined

/**
 * Pascal tiene un solo registro de piezas por página. La portada carga las de mirar y el editor las de editar: si la
 * persona pasa de una a otro sin recargar, las de editar reemplazan a las otras y nunca al revés.
 */
export function registerNodes(wanted: Level, nodes: readonly unknown[] = []): void {
  if (level === wanted || level === 'edit') return
  nodeRegistry._reset()
  for (const node of nodes) registerNode(node as AnyNodeDefinition)
  level = wanted
}

export const editorWasOpened = (): boolean => level === 'edit'
