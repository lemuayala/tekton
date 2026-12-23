import { nodeRegistry } from '@pascal-app/core'
import {
  getFloorplanNodeExtension,
  isFloorplanToolAvailableInMode,
  useEditor,
  useFloorplanMode,
} from '@pascal-app/editor'
import { useViewer } from '@pascal-app/viewer'

export interface BuildTool {
  /** Tipo de nodo de Pascal que coloca la herramienta. */
  kind: string
  label: string
  iconSrc: string
}

export interface BuildToolGroup {
  id: string
  title: string
  tools: readonly BuildTool[]
}

/**
 * Las herramientas que mostramos, con nombres de obra argentinos y en el orden en que se piensa una casa.
 * Pascal trae muchas más (instalaciones, techos especiales): se suman cuando un hito las necesite.
 */
export const BUILD_TOOL_GROUPS: readonly BuildToolGroup[] = [
  {
    id: 'aberturas',
    title: 'Aberturas',
    tools: [
      { kind: 'door', label: 'Puerta', iconSrc: '/icons/door.webp' },
      { kind: 'window', label: 'Ventana', iconSrc: '/icons/window.webp' },
      { kind: 'skylight', label: 'Claraboya', iconSrc: '/icons/skylight.webp' },
    ],
  },
  {
    id: 'estructura',
    title: 'Estructura',
    tools: [
      { kind: 'slab', label: 'Piso', iconSrc: '/icons/floor.webp' },
      { kind: 'ceiling', label: 'Cielorraso', iconSrc: '/icons/ceiling.webp' },
      { kind: 'roof', label: 'Techo', iconSrc: '/icons/roof.webp' },
      { kind: 'column', label: 'Columna', iconSrc: '/icons/column.webp' },
      { kind: 'beam', label: 'Viga', iconSrc: '/icons/beam.svg' },
      { kind: 'stair', label: 'Escalera', iconSrc: '/icons/stairs.webp' },
    ],
  },
  {
    id: 'exterior',
    title: 'Exterior y otros',
    tools: [
      { kind: 'fence', label: 'Cerco', iconSrc: '/icons/fence.webp' },
      { kind: 'zone', label: 'Zona', iconSrc: '/icons/zone.webp' },
      { kind: 'solar-panel', label: 'Panel solar', iconSrc: '/icons/solar-panel.webp' },
    ],
  },
]

/** Activa una herramienta igual que la app de Pascal (`apps/editor/lib/build-palette.ts`). */
export function activateBuildTool(kind: string): void {
  const editor = useEditor.getState()
  const definition = nodeRegistry.get(kind)
  const extension = getFloorplanNodeExtension(definition)
  if (!isFloorplanToolAvailableInMode(extension?.availableModes, useFloorplanMode.getState().mode)) {
    useFloorplanMode.getState().showExpertModeNotice(definition?.presentation?.label ?? kind)
    return
  }
  if (extension?.preferredView) editor.showView(extension.preferredView)
  useViewer.getState().setSelection({ selectedIds: [], zoneId: null })
  editor.setPhase('building')
  editor.setCatalogCategory(null)
  if (!definition?.distributionRole) editor.setToolDefaults(kind, null)
  editor.setMode('build')
  editor.setTool(kind)
}
