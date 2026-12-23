import 'server-only'
import { createLocalSceneStore, type SceneStore } from '@tekton/storage'

const globalForStore = globalThis as { __tektonSceneStore?: SceneStore }

/** Una sola instancia por proceso (también entre recargas en desarrollo). */
export function sceneStore(): SceneStore {
  globalForStore.__tektonSceneStore ??= createLocalSceneStore()
  return globalForStore.__tektonSceneStore
}
