'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { DesignWorkspace } from '@/components/design-workspace'
import type { StepId } from '@/lib/steps'
import type { ProjectSummary } from '@/projects/source'
import { createBrowserSource, findProject } from './browser-store'

export function BrowserWorkspace({ projectId, initialStep }: { projectId: string; initialStep: StepId }) {
  const source = useMemo(() => createBrowserSource(projectId), [projectId])
  const [project, setProject] = useState<ProjectSummary | null | 'loading'>('loading')

  useEffect(() => {
    findProject(projectId)
      .then((found) => {
        if (found) document.title = `${found.name} · Tekton`
        setProject(found)
      })
      .catch(() => setProject(null))
  }, [projectId])

  if (project === 'loading') return <p className="p-6 text-tk-dim">Abriendo tu proyecto…</p>
  if (!project) {
    return (
      <main className="mx-auto flex max-w-lg flex-col gap-3 p-8">
        <h1 className="text-2xl font-semibold">Este proyecto no está en este navegador</h1>
        <p className="text-tk-text-2">
          Las casas quedan guardadas donde las diseñaste. Abrilo desde ese navegador, o descargá ahí una copia
          y abrila acá.
        </p>
        <Link href="/" className="text-tk-link underline">
          Ir al inicio
        </Link>
      </main>
    )
  }
  return (
    <DesignWorkspace
      projectId={projectId}
      name={project.name}
      initialStep={initialStep}
      source={source}
      assistant={false}
    />
  )
}
