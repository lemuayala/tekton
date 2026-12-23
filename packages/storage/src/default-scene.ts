import { SceneBridge } from '@pascal-app/mcp'
import { createSceneOperations } from '@pascal-app/mcp/operations'
import type { SceneWithGraph } from '@pascal-app/mcp/storage'

/**
 * La escena con la que nace un proyecto: lote, edificio y planta baja, sin nada construido. Es la misma que arma el
 * editor al abrir uno vacío; guardarla de entrada deja que la IA cargue el lote antes de que alguien lo abra.
 */
export function defaultSceneGraph(): SceneWithGraph['graph'] {
  const bridge = new SceneBridge()
  bridge.loadDefault()
  return createSceneOperations({ bridge }).exportSceneGraph()
}
