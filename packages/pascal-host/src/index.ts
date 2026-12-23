import { bootstrapPascal } from './bootstrap'
import { PascalEditor } from './pascal-editor'

export type { PanelId } from './panels'
export type { PascalEditorProps, SaveStatus, SceneGraph } from './pascal-editor'

/** Única puerta de entrada: arranca Pascal y recién entonces entrega el componente, listo para `next/dynamic`. */
export async function loadPascalEditor(): Promise<typeof PascalEditor> {
  await bootstrapPascal()
  return PascalEditor
}
