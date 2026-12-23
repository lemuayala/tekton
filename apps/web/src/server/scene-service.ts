import {
  type SceneMeta,
  SceneNotFoundError,
  type SceneStore,
  SceneVersionConflictError,
  SceneWipeBlockedError,
} from '@tekton/storage'
import { z } from 'zod'

/**
 * Casos de uso de escenas, sin HTTP: las rutas de la API solo traducen. Así se prueban sin levantar Next.
 */

export const CreateSceneInput = z.object({ name: z.string().trim().min(1).max(120) })

export const SaveSceneInput = z.object({
  name: z.string().trim().min(1).max(120),
  graph: z
    .object({ nodes: z.record(z.string(), z.unknown()), rootNodeIds: z.array(z.string()) })
    .passthrough(),
})

const emptyGraph = { nodes: {}, rootNodeIds: [] }

export type SaveResult =
  | { ok: true; meta: SceneMeta }
  | { ok: false; error: 'not_found' | 'version_conflict' | 'empty_graph_rejected' }

export function createSceneService(store: SceneStore) {
  return {
    list: () => store.list(),

    create: (input: z.infer<typeof CreateSceneInput>) =>
      store.save({ name: input.name, graph: emptyGraph, saveMode: 'checkpoint' }),

    load: (id: string) => store.load(id),

    async save(
      id: string,
      input: z.infer<typeof SaveSceneInput>,
      expectedVersion?: number,
    ): Promise<SaveResult> {
      const current = await store.load(id)
      if (!current) return { ok: false, error: 'not_found' }
      // Nunca pisar una escena con contenido con una vacía: casi siempre es un editor que no terminó de cargar.
      if (Object.keys(input.graph.nodes).length === 0 && current.nodeCount > 0) {
        return { ok: false, error: 'empty_graph_rejected' }
      }
      try {
        const meta = await store.save({
          id,
          name: input.name,
          graph: input.graph as never,
          saveMode: 'draft',
          ...(expectedVersion === undefined ? {} : { expectedVersion }),
        })
        return { ok: true, meta }
      } catch (error) {
        if (error instanceof SceneVersionConflictError) return { ok: false, error: 'version_conflict' }
        if (error instanceof SceneWipeBlockedError) return { ok: false, error: 'empty_graph_rejected' }
        if (error instanceof SceneNotFoundError) return { ok: false, error: 'not_found' }
        throw error
      }
    },
  }
}

export type SceneService = ReturnType<typeof createSceneService>
