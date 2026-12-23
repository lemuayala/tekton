'use client'

import { ProjectName } from '@tekton/domain'
import { Button } from '@tekton/ui'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import { OpenCopy } from '@/components/open-copy'
import { ProjectsPanel } from '@/components/projects-panel'
import type { ProjectSummary } from '@/projects/source'
import { createProject, listProjects, removeProject } from './browser-store'

/** Los proyectos de este navegador (edición web). */
export function BrowserProjects() {
  const router = useRouter()
  const [projects, setProjects] = useState<ProjectSummary[] | null>(null)
  const [removing, setRemoving] = useState<ProjectSummary | null>(null)
  const [problem, setProblem] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      setProjects(await listProjects())
    } catch {
      setProjects([])
      setProblem(
        'Este navegador no deja guardar proyectos. Si estás en modo privado, abrí una ventana común.',
      )
    }
  }, [])
  useEffect(() => void refresh(), [refresh])

  const create = async (form: FormData) => {
    const name = ProjectName.safeParse(form.get('name') || 'Mi casa').data ?? 'Mi casa'
    try {
      router.push(`/proyecto/${await createProject(name)}?paso=lote`)
    } catch {
      setProblem('No se pudo guardar el proyecto en este navegador.')
    }
  }

  return (
    <ProjectsPanel
      projects={projects}
      create={create}
      renderAction={(project) => (
        <button
          type="button"
          aria-label={`Borrar ${project.name}`}
          className="px-4 py-3 text-xs text-tk-text-2 underline"
          onClick={() => setRemoving(project)}
        >
          Borrar
        </button>
      )}
      footer={
        <>
          {removing ? (
            <div role="alert" className="flex flex-wrap items-center gap-2 text-sm">
              <span className="basis-full">¿Borrar “{removing.name}”? No se puede deshacer.</span>
              <Button
                variant="glass"
                onClick={async () => {
                  await removeProject(removing.id)
                  setRemoving(null)
                  await refresh()
                }}
              >
                Borrar para siempre
              </Button>
              <Button variant="glass" onClick={() => setRemoving(null)}>
                Cancelar
              </Button>
            </div>
          ) : null}
          <OpenCopy create={({ name, graph }) => createProject(name, graph)} />
          {problem ? (
            <p role="alert" className="text-sm text-red-300">
              {problem}
            </p>
          ) : null}
          <p className="text-sm text-tk-text-2">
            Tus casas se guardan solo en este navegador: nadie más las ve. Si borrás los datos del navegador,
            se pierden. Descargá una copia desde “Llevar al arquitecto”.
          </p>
        </>
      }
    />
  )
}
