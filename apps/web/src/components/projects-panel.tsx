import { Button, GlassPanel } from '@tekton/ui'
import Link from 'next/link'
import type { ReactNode } from 'react'
import type { ProjectSummary } from '@/projects/source'

const dateFormat = new Intl.DateTimeFormat('es-AR', { dateStyle: 'medium' })

interface ProjectsPanelProps {
  /** null mientras se están leyendo. */
  projects: readonly ProjectSummary[] | null
  create: (form: FormData) => Promise<void>
  renderAction?: (project: ProjectSummary) => ReactNode
  footer?: ReactNode
}

export function ProjectsPanel({ projects, create, renderAction, footer }: ProjectsPanelProps) {
  return (
    <GlassPanel as="section" aria-labelledby="proyectos" className="flex flex-col gap-4">
      <h2 id="proyectos" className="text-lg font-semibold">
        Tus proyectos
      </h2>
      {projects === null ? (
        <p className="text-sm text-tk-dim">Buscando tus proyectos…</p>
      ) : projects.length === 0 ? (
        <p className="text-sm text-tk-dim">Todavía no hay proyectos. Empezá uno abajo.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-white/10 rounded-2xl border border-white/10 bg-tk-inset">
          {projects.map((p) => (
            <li key={p.id} className="flex items-center">
              <Link
                href={`/proyecto/${p.id}`}
                className="flex min-w-0 flex-1 items-center justify-between gap-3 px-4 py-3 hover:bg-white/5"
              >
                <span className="truncate font-medium">{p.name}</span>
                <span className="shrink-0 font-mono text-xs text-tk-dim">
                  {dateFormat.format(new Date(p.updatedAt))}
                </span>
              </Link>
              {renderAction?.(p)}
            </li>
          ))}
        </ul>
      )}
      <form action={create} className="flex flex-wrap gap-2">
        <label htmlFor="name" className="sr-only">
          Nombre del proyecto
        </label>
        <input
          id="name"
          name="name"
          placeholder="Mi casa"
          maxLength={120}
          className="h-12 min-w-0 flex-1 rounded-full border border-white/15 bg-white/5 px-5 text-tk-text placeholder:text-tk-dim focus:outline-2 focus:outline-tk-link"
        />
        <Button type="submit" size="lg">
          Empezar un proyecto
        </Button>
      </form>
      {footer}
    </GlassPanel>
  )
}
