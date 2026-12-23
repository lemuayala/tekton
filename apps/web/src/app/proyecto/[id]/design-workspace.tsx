'use client'

import type { SaveStatus, SceneGraph } from '@tekton/pascal-host'
import { StepNav } from '@tekton/ui'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useCallback, useRef, useState } from 'react'
import { projectSteps } from '@/lib/steps'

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
}

const STATUS_LABEL: Partial<Record<SaveStatus, string>> = {
  pending: 'Cambios sin guardar',
  saving: 'Guardando…',
  saved: 'Guardado',
  paused: 'Guardado en pausa',
}

export function DesignWorkspace({ projectId, name, initialVersion }: DesignWorkspaceProps) {
  const versionRef = useRef(initialVersion)
  const [status, setStatus] = useState<SaveStatus>('idle')

  const load = useCallback(async (): Promise<SceneGraph | null> => {
    const res = await fetch(`/api/scenes/${projectId}`, { cache: 'no-store' })
    if (!res.ok) throw new Error(`No se pudo abrir el proyecto (${res.status})`)
    const scene = (await res.json()) as { version: number; graph: SceneGraph; nodeCount: number }
    versionRef.current = scene.version
    return scene.nodeCount > 0 ? scene.graph : null
  }, [projectId])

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
            current="disenar"
            renderLink={(step, props) => <Link href={step.href as never} {...props} />}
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
        <PascalEditor projectId={projectId} load={load} save={save} onSaveStatusChange={setStatus} />
      </div>
    </div>
  )
}
