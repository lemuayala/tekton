'use client'

import type { PanelId, SaveStatus } from '@tekton/pascal-host'
import { StepNav } from '@tekton/ui'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useCallback, useState } from 'react'
import { panelOf, projectSteps, type StepId, stepHref, stepOf } from '@/lib/steps'
import type { ProjectSource } from '@/projects/source'

// El editor usa WebGPU y APIs del navegador: se carga solo en el cliente.
const PascalEditor = dynamic(() => import('@tekton/pascal-host').then((m) => m.loadPascalEditor()), {
  ssr: false,
  loading: () => (
    <div className="grid h-full place-items-center text-tk-dim" role="status">
      Cargando el editor 3D…
    </div>
  ),
})

interface DesignWorkspaceProps {
  projectId: string
  name: string
  initialStep: StepId
  source: ProjectSource
  /** La edición web no trae la IA: necesita el servidor de esta computadora. */
  assistant: boolean
}

const STATUS_LABEL: Partial<Record<SaveStatus, string>> = {
  pending: 'Cambios sin guardar',
  saving: 'Guardando…',
  saved: 'Guardado',
  paused: 'Guardado en pausa',
}

export function DesignWorkspace({ projectId, name, initialStep, source, assistant }: DesignWorkspaceProps) {
  const [status, setStatus] = useState<SaveStatus>('idle')

  const [panel, setPanel] = useState<PanelId>(panelOf(initialStep))
  const step = stepOf(panel)

  const showPanel = useCallback(
    (next: PanelId) => {
      setPanel(next)
      // La dirección acompaña al paso (se puede recargar o guardar) sin volver a pedir la página.
      window.history.replaceState(null, '', stepHref(projectId, stepOf(next)))
    },
    [projectId],
  )

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex flex-wrap items-center gap-3 border-b border-tk-line bg-tk-bg px-4 py-2">
        <Link href="/" className="font-semibold">
          Tekton <span className="font-normal text-tk-dim">/ {name}</span>
        </Link>
        <div className="mx-auto">
          <StepNav
            steps={projectSteps(projectId)}
            current={step}
            renderLink={({ id, href }, props) => (
              <a
                href={href}
                onClick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey) return
                  event.preventDefault()
                  showPanel(panelOf(id as StepId))
                }}
                {...props}
              />
            )}
          />
        </div>
        <output
          aria-live="polite"
          className="min-w-32 text-right text-xs text-tk-dim"
          data-testid="save-state"
          data-status={status}
        >
          {status === 'error' ? <span className="text-red-300">Error al guardar</span> : STATUS_LABEL[status]}
        </output>
      </header>
      <div className="relative min-h-0 flex-1">
        <PascalEditor
          projectId={projectId}
          projectName={name}
          assistant={assistant}
          load={source.load}
          save={source.save}
          subscribe={source.subscribe}
          onSaveStatusChange={setStatus}
          panel={panel}
          onPanelChange={showPanel}
        />
      </div>
    </div>
  )
}
