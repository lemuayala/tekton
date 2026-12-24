import { type AnyNodeDefinition, nodeRegistry, registerNode } from '@pascal-app/core'

/** `view` solo dibuja; `edit` suma las herramientas y pesa mucho más. */
type Level = 'view' | 'edit'

let level: Level | undefined

/**
 * Pascal junta los muebles y las aberturas en unas pocas mallas para dibujar menos. En la portada cada pieza se mueve
 * sola (la casa se arma y se desarma), así que ninguna entra en esas mallas.
 */
function onItsOwn(node: AnyNodeDefinition): AnyNodeDefinition {
  const batchable = node.capabilities?.batchable
  if (!batchable) return node
  return {
    ...node,
    capabilities: { ...node.capabilities, batchable: { ...batchable, excluded: () => true } },
  }
}

/**
 * Pascal tiene un solo registro de piezas por página. La portada carga las de mirar y el editor las de editar: si la
 * persona pasa de una a otro sin recargar, las de editar reemplazan a las otras y nunca al revés.
 */
export function registerNodes(wanted: Level, nodes: readonly unknown[] = []): void {
  if (level === wanted || level === 'edit') return
  nodeRegistry._reset()
  for (const node of nodes as readonly AnyNodeDefinition[])
    registerNode(wanted === 'view' ? onItsOwn(node) : node)
  level = wanted
}

export const editorWasOpened = (): boolean => level === 'edit'
