import type { SceneStore } from '@pascal-app/mcp/storage'

export interface SceneChange {
  sceneId: string
  version: number
}

/** Un almacén que además avisa cuando la IA cambia una escena, para que el editor abierto se actualice solo. */
export interface ObservableSceneStore extends SceneStore {
  subscribe(sceneId: string, listener: (change: SceneChange) => void): () => void
}

/**
 * Suma avisos en memoria a un almacén. Pascal registra un evento por cada cambio hecho por MCP (los del editor no),
 * y el MCP corre en el mismo proceso que la app: escuchar ahí evita consultar la base cada segundo.
 */
export function observeScenes(store: SceneStore): ObservableSceneStore {
  const listeners = new Map<string, Set<(change: SceneChange) => void>>()
  const append = store.appendSceneEvent?.bind(store)
  if (!append) throw new Error('El almacén no registra eventos de escena')
  return Object.assign(store, {
    async appendSceneEvent(event: Parameters<typeof append>[0]) {
      const stored = await append(event)
      for (const listener of listeners.get(event.sceneId) ?? []) {
        listener({ sceneId: event.sceneId, version: event.version })
      }
      return stored
    },
    subscribe(sceneId: string, listener: (change: SceneChange) => void) {
      const set = listeners.get(sceneId) ?? new Set()
      listeners.set(sceneId, set.add(listener))
      return () => {
        set.delete(listener)
        if (set.size === 0) listeners.delete(sceneId)
      }
    },
  })
}
