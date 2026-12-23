'use client'

import type { PanelId, SaveStatus, SceneGraph } from '@tekton/pascal-host'
import { StepNav } from '@tekton/ui'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useCallback, useRef, useState } from 'react'
import { panelOf, projectSteps, type StepId, stepHref, stepOf } from '@/lib/steps'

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
  initialVersion: number
  initialStep: StepId
}

const STATUS_LABEL: Partial<Record<SaveStatus, string>> = {
  pending: 'Cambios sin guardar',
  saving: 'Guardando…',
  saved: 'Guardado',
  paused: 'Guardado en pausa',
}

interface StoredScene {
  version: number
  graph: SceneGraph
  nodeCount: number
}

export function DesignWorkspace({ projectId, name, initialVersion, initialStep }: DesignWorkspaceProps) {
  const versionRef = useRef(initialVersion)
  const loadedRef = useRef(false)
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

  const fetchScene = useCallback(async (): Promise<StoredScene> => {
    const res = await fetch(`/api/scenes/${projectId}`, { cache: 'no-store' })
    if (!res.ok) throw new Error(`No se pudo abrir el proyecto (${res.status})`)
    return res.json()
  }, [projectId])

  const load = useCallback(async (): Promise<SceneGraph | null> => {
    const scene = await fetchScene()
    versionRef.current = scene.version
    loadedRef.current = true
    return scene.nodeCount > 0 ? scene.graph : null
  }, [fetchScene])

  /** Cambios de la IA: llega el número de versión y, si es más nueva que la nuestra, se trae la escena. */
  const subscribe = useCallback(
    (apply: (graph: SceneGraph) => void) => {
      const events = new EventSource(`/api/scenes/${projectId}/events`)
      events.onmessage = async (event) => {
        const { version } = JSON.parse(event.data) as { version: number }
        if (!loadedRef.current || version <= versionRef.current) return
        try {
          const scene = await fetchScene()
          if (scene.version <= versionRef.current) return
          versionRef.current = scene.version
          apply(scene.graph)
        } catch (error) {
          console.error('[tekton] No se pudo traer el cambio de la IA', error)
        }
      }
      return () => events.close()
    },
    [projectId, fetchScene],
  )

  const save = useCallback(
    async (graph: SceneGraph, options?: { keepalive?: boolean }) => {
      const res = await fetch(`/api/scenes/${projectId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'If-Match': String(versionRef.current) },
        body: JSON.stringify({ name, graph }),
        ...(options?.keepalive ? { keepalive: true } : {}),
      })
      if (!res.ok) throw new Error(`No se pudo guardar (${res.status})`)
      versionRef.current = ((await res.json()) as { version: number }).version
    },
    [projectId, name],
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
          load={load}
          save={save}
          subscribe={subscribe}
          onSaveStatusChange={setStatus}
          panel={panel}
          onPanelChange={showPanel}
        />
      </div>
    </div>
  )
}
