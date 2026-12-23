'use client'

import { ItemsPanel, MaterialPaintPanel, type SidebarTab, useEditor } from '@pascal-app/editor'
import { Hammer, Layers, type LucideIcon, Package, Palette, Settings } from 'lucide-react'
import { type ComponentType, useEffect } from 'react'
import { BuildPanel } from './build-panel'

/** Pintar dura lo que dura abierto el panel: al salir se vuelve a seleccionar. */
function PaintPanel() {
  useEffect(() => {
    const editor = useEditor.getState()
    if (editor.mode !== 'material-paint') {
      editor.setPhase('building')
      editor.armMaterialPaint()
    }
    return () => {
      const current = useEditor.getState()
      if (current.mode === 'material-paint') current.setMode('select')
    }
  }, [])
  return (
    <div className="flex h-full flex-col overflow-y-auto p-3">
      <MaterialPaintPanel />
    </div>
  )
}

/** Solo el catálogo incluido: no hay objetos subidos, así que esos filtros no aportan. */
function CatalogPanel() {
  return <ItemsPanel showSourceFilter={false} showTagFilters={false} />
}

/** "site" y "settings" son paneles propios de Pascal: el editor los dibuja por su id. */
const BuiltIn = () => null

function tab(id: string, label: string, Icon: LucideIcon, component: ComponentType) {
  return {
    id,
    label,
    component,
    mobileDefaultSnap: 0.5,
    icon: <Icon aria-hidden className="size-5" />,
    mobileIcon: <Icon aria-hidden className="size-5" />,
  } satisfies SidebarTab & { component: ComponentType }
}

export const SIDEBAR_TABS = [
  tab('site', 'Escena', Layers, BuiltIn),
  tab('build', 'Construir', Hammer, BuildPanel),
  tab('paint', 'Pintar', Palette, PaintPanel),
  tab('items', 'Objetos', Package, CatalogPanel),
  tab('settings', 'Ajustes', Settings, BuiltIn),
]
