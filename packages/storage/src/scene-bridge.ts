import { randomUUID } from 'node:crypto'
import { captureRegistryVersions, openDetachedScene } from '@pascal-app/core/runtime'
import { SceneBridge } from '@pascal-app/mcp'

const EMPTY = { nodes: {}, rootNodeIds: [], collections: {}, materials: {}, installedPlugins: [] }

/**
 * Un puente al motor de Pascal con su propia escena en memoria, ya con el lote inicial.
 *
 * `new SceneBridge()` a secas usa la escena del editor, que es UNA por proceso: en un servidor, dos conexiones
 * escribirían sobre la misma casa y un proyecto nuevo nacería con lo del anterior. Acá siempre se crea por esta vía.
 */
export function createIsolatedBridge(): SceneBridge {
  const runtime = openDetachedScene(EMPTY, {
    base: { kind: 'draft', id: randomUUID(), updatedAt: new Date().toISOString() },
    context: {
      activeLevelId: null,
      selection: [],
      units: 'metric',
      catalogVersion: '',
      registryVersions: captureRegistryVersions(),
    },
    ids: (prefix) => `${prefix}_${randomUUID().replaceAll('-', '').slice(0, 16)}`,
  })
  const bridge = new SceneBridge({ runtime })
  bridge.loadDefault()
  bridge.clearHistory()
  return bridge
}
