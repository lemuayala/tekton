import { z } from 'zod'

export const ProjectName = z.string().trim().min(1).max(120)

/** La escena tal como la guarda Pascal: acá solo se controla la forma, el contenido lo valida su motor. */
export const ProjectGraph = z
  .object({ nodes: z.record(z.string(), z.unknown()), rootNodeIds: z.array(z.string()) })
  .passthrough()
export type ProjectGraph = z.infer<typeof ProjectGraph>

/** Una casa en un archivo: sirve de respaldo y para pasarla entre la web y la computadora. */
export const ProjectCopy = z.object({
  format: z.literal('tekton'),
  version: z.literal(1),
  name: ProjectName,
  graph: ProjectGraph.refine(
    (graph) =>
      graph.rootNodeIds.length > 0 && graph.rootNodeIds.every((id) => Object.hasOwn(graph.nodes, id)),
    'La copia está incompleta',
  ),
})
export type ProjectCopy = z.infer<typeof ProjectCopy>

export const PROJECT_COPY_MAX_BYTES = 20_000_000

export const createProjectCopy = (name: string, graph: ProjectGraph): ProjectCopy =>
  ProjectCopy.parse({ format: 'tekton', version: 1, name, graph })

/** Devuelve null si el archivo no es una copia de Tekton. */
export function readProjectCopy(text: string): ProjectCopy | null {
  try {
    return ProjectCopy.safeParse(JSON.parse(text)).data ?? null
  } catch {
    return null
  }
}

/** "Mi casa / 2" → "mi-casa-2.tekton.json". */
export function projectCopyFileName(name: string): string {
  const slug = name
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return `${slug || 'casa'}.tekton.json`
}
