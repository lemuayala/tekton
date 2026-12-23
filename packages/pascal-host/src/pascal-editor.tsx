'use client'

import {
  applySceneGraphToEditor,
  Editor,
  getSavedSceneDocument,
  type SaveStatus,
  type SceneGraph,
} from '@pascal-app/editor'
import { type ReactNode, useCallback, useEffect, useMemo, useRef } from 'react'
import { ChatProvider } from './chat/use-chat'
import { EDITOR_LOCALE } from './i18n/register'
import { onPanelOpened, openPanel, type PanelId } from './panels'
import { ProjectProvider } from './project-context'
import { SIDEBAR_TABS } from './sidebar-tabs'

export type { SaveStatus, SceneGraph }

export interface PascalEditorProps {
  projectId: string
  projectName: string
  assistant: boolean
  /** Devuelve la escena guardada (o null si es nueva). */
  load: () => Promise<SceneGraph | null>
  /** Guarda la escena. `keepalive` llega en el guardado al cerrar la pestaña. */
  save: (scene: SceneGraph, options?: { keepalive?: boolean }) => Promise<void>
  /** Avisa cuando otro (la IA) cambió la escena guardada; el editor la muestra sin recargar. */
  subscribe?: (apply: (scene: SceneGraph) => void) => () => void
  /** Estado del autoguardado de Pascal (pendiente, guardando, guardado, error…). */
  onSaveStatusChange?: (status: SaveStatus) => void
  /** Panel lateral abierto. */
  panel?: PanelId
  onPanelChange?: (panel: PanelId) => void
  navbarSlot?: ReactNode
}

const fingerprint = () => JSON.stringify(getSavedSceneDocument().nodes)

/**
 * El editor de Pascal adentro de Tekton. La app nunca importa `@pascal-app/editor` directo: pasa por acá,
 * así un cambio de versión o de API de Pascal se arregla en un solo lugar.
 */
export function PascalEditor({
  projectId,
  projectName,
  assistant,
  load,
  save,
  subscribe,
  onSaveStatusChange,
  panel,
  onPanelChange,
  navbarSlot,
}: PascalEditorProps) {
  /** La última escena que llegó de afuera: si el autoguardado trae esa misma, ya está guardada. */
  const received = useRef<string | null>(null)

  useEffect(
    () =>
      subscribe?.((scene) => {
        applySceneGraphToEditor(scene)
        received.current = fingerprint()
      }),
    [subscribe],
  )

  const saveOwnChanges = useCallback<PascalEditorProps['save']>(
    async (scene, options) => {
      if (received.current !== null && JSON.stringify(scene.nodes) === received.current) return
      received.current = null
      await save(scene, options)
    },
    [save],
  )

  useEffect(() => {
    if (panel) openPanel(panel)
  }, [panel])
  useEffect(() => (onPanelChange ? onPanelOpened(onPanelChange) : undefined), [onPanelChange])

  const project = useMemo(
    () => ({ id: projectId, name: projectName, assistant }),
    [projectId, projectName, assistant],
  )

  return (
    <div className="dark h-full w-full">
      <ProjectProvider value={project}>
        <ChatProvider projectId={projectId} enabled={assistant}>
          <Editor
            locale={EDITOR_LOCALE}
            layoutVersion="v2"
            sidebarTabs={SIDEBAR_TABS}
            projectId={projectId}
            guardAgainstSceneWipe
            onLoad={load}
            onSave={saveOwnChanges}
            onSaveStatusChange={onSaveStatusChange}
            navbarSlot={navbarSlot}
          />
        </ChatProvider>
      </ProjectProvider>
    </div>
  )
}
