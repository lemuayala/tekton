import 'server-only'
import { createLocalSceneStore, type ObservableSceneStore, observeScenes } from '@tekton/storage'

const globalForStore = globalThis as { __tektonSceneStore?: ObservableSceneStore }

/** Una sola instancia por proceso (también entre recargas en desarrollo): el editor y la IA comparten los avisos. */
export function sceneStore(): ObservableSceneStore {
  globalForStore.__tektonSceneStore ??= observeScenes(createLocalSceneStore())
  return globalForStore.__tektonSceneStore
}
