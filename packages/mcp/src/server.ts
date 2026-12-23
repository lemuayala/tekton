import type { McpServer } from '@modelcontextprotocol/server'
import { createPascalMcpServer, SceneBridge } from '@pascal-app/mcp'
import { createSceneOperations, type SceneOperations } from '@pascal-app/mcp/operations'
import type { SceneStore } from '@tekton/storage'
import { INSTRUCTIONS } from './instructions'
import { registerLotTools } from './lot-tools'

/** Herramientas que eligen ellas mismas el proyecto: no hay nada que poner al día antes. */
const BINDS_A_PROJECT = new Set(['load_scene', 'create_project', 'list_scenes'])

/**
 * El servidor MCP de Tekton: todas las herramientas de Pascal más las nuestras, sobre el mismo almacén que el editor.
 * Cada sesión de la IA tiene su propia instancia, con su copia de la escena en memoria.
 */
export function createTektonMcpServer(store: SceneStore): McpServer {
  const bridge = new SceneBridge()
  bridge.loadDefault()
  bridge.clearHistory()
  const operations = createSceneOperations({ bridge, store })
  const server = createPascalMcpServer({
    bridge,
    operations,
    store,
    name: 'tekton',
    instructions: INSTRUCTIONS,
    executeTool: async ({ name, execute }) => {
      if (!BINDS_A_PROJECT.has(name)) await catchUp(operations)
      return execute()
    },
  })
  registerLotTools(server, operations)
  return server
}

/**
 * Si la persona cambió algo en el editor desde la última herramienta, la sesión toma esa versión antes de seguir.
 * Sin esto Pascal rechaza la escritura con `live_sync_version_conflict` y la IA trabajaría sobre una casa vieja.
 */
export async function catchUp(operations: SceneOperations): Promise<void> {
  const active = operations.getActiveScene()
  if (!active) return
  const stored = await operations.loadStoredScene(active.id)
  if (!stored || stored.version === active.version || stored.nodeCount === 0) return
  operations.loadJSON(stored.graph)
  operations.setActiveScene(stored)
}
