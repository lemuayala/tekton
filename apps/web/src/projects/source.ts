import type { ProjectGraph } from '@tekton/domain'

export interface ProjectSummary {
  id: string
  name: string
  updatedAt: string
}

/** De dónde sale y adónde vuelve la casa abierta. El editor no sabe si es un servidor o el navegador. */
export interface ProjectSource {
  /** null si todavía no hay nada dibujado. */
  load: () => Promise<ProjectGraph | null>
  save: (graph: ProjectGraph, options?: { keepalive?: boolean }) => Promise<void>
  /** Avisa cuando otro (la IA, otra pestaña) guardó una versión más nueva. */
  subscribe: (apply: (graph: ProjectGraph) => void) => () => void
}
