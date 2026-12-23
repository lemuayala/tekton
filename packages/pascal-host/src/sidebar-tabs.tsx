'use client'

import { ItemsPanel, MaterialPaintPanel, type SidebarTab, useEditor } from '@pascal-app/editor'
import {
  Bot,
  Hammer,
  LandPlot,
  Layers,
  type LucideIcon,
  Package,
  Palette,
  Send,
  Settings,
  Sun,
} from 'lucide-react'
import { type ComponentType, useEffect } from 'react'
import { AiPanel } from './ai-panel'
import { BuildPanel } from './build-panel'
import { ExportPanel } from './export-panel'
import { LotPanel } from './lot-panel'
import type { PanelId } from './panels'
import { SunPanel } from './sun-panel'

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

function tab(id: PanelId, label: string, Icon: LucideIcon, component: ComponentType) {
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
  tab('lote', 'Mi lote', LandPlot, LotPanel),
  tab('site', 'Escena', Layers, BuiltIn),
  tab('build', 'Construir', Hammer, BuildPanel),
  tab('paint', 'Pintar', Palette, PaintPanel),
  tab('items', 'Objetos', Package, CatalogPanel),
  tab('sol', 'Sol', Sun, SunPanel),
  tab('ia', 'Tu IA', Bot, AiPanel),
  tab('llevar', 'Llevar', Send, ExportPanel),
  tab('settings', 'Ajustes', Settings, BuiltIn),
]
