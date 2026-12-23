import { showSidebarPanel, useEditor } from '@pascal-app/editor'

export type PanelId = 'lote' | 'site' | 'build' | 'paint' | 'items' | 'sol' | 'ia' | 'llevar' | 'settings'

/** Abre un panel del editor (y despliega la barra lateral si estaba cerrada). */
export function openPanel(id: PanelId): void {
  showSidebarPanel(id)
}

export function onPanelOpened(listener: (id: PanelId) => void): () => void {
  return useEditor.subscribe((state, previous) => {
    if (state.activeSidebarPanel !== previous.activeSidebarPanel)
      listener(state.activeSidebarPanel as PanelId)
  })
}
