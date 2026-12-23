'use client'

import { Editor, type SaveStatus, type SceneGraph } from '@pascal-app/editor'
import type { ReactNode } from 'react'
import { EDITOR_LOCALE } from './i18n/register'
import { SIDEBAR_TABS } from './sidebar-tabs'

export type { SaveStatus, SceneGraph }

export interface PascalEditorProps {
  projectId: string
  /** Devuelve la escena guardada (o null si es nueva). */
  load: () => Promise<SceneGraph | null>
  /** Guarda la escena. `keepalive` llega en el guardado al cerrar la pestaña. */
  save: (scene: SceneGraph, options?: { keepalive?: boolean }) => Promise<void>
  /** Estado del autoguardado de Pascal (pendiente, guardando, guardado, error…). */
  onSaveStatusChange?: (status: SaveStatus) => void
  navbarSlot?: ReactNode
}

/**
 * El editor de Pascal adentro de Tekton. La app nunca importa `@pascal-app/editor` directo: pasa por acá,
 * así un cambio de versión o de API de Pascal se arregla en un solo lugar.
 */
export function PascalEditor({ projectId, load, save, onSaveStatusChange, navbarSlot }: PascalEditorProps) {
  return (
    <div className="dark h-full w-full">
      <Editor
        locale={EDITOR_LOCALE}
        layoutVersion="v2"
        sidebarTabs={SIDEBAR_TABS}
        projectId={projectId}
        guardAgainstSceneWipe
        onLoad={load}
        onSave={save}
        onSaveStatusChange={onSaveStatusChange}
        navbarSlot={navbarSlot}
      />
    </div>
  )
}
