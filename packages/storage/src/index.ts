/**
 * Puerto de persistencia de escenas.
 *
 * Reutilizamos el contrato `SceneStore` de Pascal tal cual: así el editor, nuestra API y el servidor MCP que usa
 * Claude leen y escriben el mismo almacén. Hoy el adaptador es SQLite local; mañana puede ser otro (Supabase)
 * sin tocar la app, porque todos dependen de la interfaz y no de la implementación.
 */
export type {
  SceneDeleteResult,
  SceneEvent,
  SceneId,
  SceneListOptions,
  SceneMeta,
  SceneSaveOptions,
  SceneStore,
  SceneWithGraph,
} from '@pascal-app/mcp/storage'
export {
  SceneInvalidError,
  SceneNotFoundError,
  SceneTooLargeError,
  SceneVersionConflictError,
  SceneWipeBlockedError,
} from '@pascal-app/mcp/storage'
export { defaultSceneGraph } from './default-scene'
export { createLocalSceneStore, type LocalSceneStoreOptions, resolveDataDir } from './local-store'
export { createIsolatedBridge } from './scene-bridge'
export { type ObservableSceneStore, observeScenes, type SceneChange } from './scene-feed'
