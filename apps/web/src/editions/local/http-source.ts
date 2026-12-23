import type { ProjectGraph } from '@tekton/domain'
import type { ProjectSource } from '@/projects/source'

interface StoredScene {
  version: number
  graph: ProjectGraph
  nodeCount: number
}

/** Edición local: la casa vive en la base de datos de esta computadora, que comparte con la IA. */
export function createHttpSource(projectId: string, name: string): ProjectSource {
  const url = `/api/scenes/${projectId}`
  let version: number | null = null

  const fetchScene = async (): Promise<StoredScene> => {
    const res = await fetch(url, { cache: 'no-store' })
    if (!res.ok) throw new Error(`No se pudo abrir el proyecto (${res.status})`)
    return res.json()
  }

  return {
    async load() {
      const scene = await fetchScene()
      version = scene.version
      return scene.nodeCount > 0 ? scene.graph : null
    },

    async save(graph, options) {
      const res = await fetch(url, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...(version ? { 'If-Match': String(version) } : {}) },
        body: JSON.stringify({ name, graph }),
        ...(options?.keepalive ? { keepalive: true } : {}),
      })
      if (!res.ok) throw new Error(`No se pudo guardar (${res.status})`)
      version = ((await res.json()) as { version: number }).version
    },

    /** Llega el número de versión y, si es más nueva que la nuestra, se trae la escena. */
    subscribe(apply) {
      const events = new EventSource(`${url}/events`)
      events.onmessage = async (event) => {
        const latest = JSON.parse(event.data) as { version: number }
        if (version === null || latest.version <= version) return
        try {
          const scene = await fetchScene()
          if (scene.version <= version) return
          version = scene.version
          apply(scene.graph)
        } catch (error) {
          console.error('[tekton] No se pudo traer el cambio de la IA', error)
        }
      }
      return () => events.close()
    },
  }
}
