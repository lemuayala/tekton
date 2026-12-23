import type { PanelId } from '@tekton/pascal-host'
import type { Step } from '@tekton/ui'

export type StepId = 'lote' | 'disenar' | 'sol' | 'ia' | 'llevar'

/** Cada paso es un panel sobre la misma escena 3D: cambiar de paso nunca saca al dueño de su casa. */
const STEP_PANELS: Readonly<Record<StepId, PanelId>> = {
  lote: 'lote',
  disenar: 'build',
  sol: 'sol',
  ia: 'ia',
  llevar: 'llevar',
}

const LABELS: Readonly<Record<StepId, string>> = {
  lote: 'Mi lote',
  disenar: 'Diseñar',
  sol: 'Sol',
  ia: 'Tu IA',
  llevar: 'Llevar al arquitecto',
}

const STEP_IDS = Object.keys(LABELS) as StepId[]

export const panelOf = (step: StepId): PanelId => STEP_PANELS[step]

/** Los paneles sin paso propio (Escena, Pintar, Objetos, Ajustes) son parte de diseñar. */
export function stepOf(panel: PanelId): StepId {
  return STEP_IDS.find((id) => STEP_PANELS[id] === panel) ?? 'disenar'
}

/** Lee `?paso=`; cualquier otra cosa abre en Diseñar. */
export function parseStep(value: unknown): StepId {
  return STEP_IDS.find((id) => id === value) ?? 'disenar'
}

export const stepHref = (projectId: string, step: StepId): string =>
  step === 'disenar' ? `/proyecto/${projectId}` : `/proyecto/${projectId}?paso=${step}`

/** Los pasos del recorrido, en orden. */
export function projectSteps(projectId: string): readonly (Step & { id: StepId })[] {
  return STEP_IDS.map((id) => ({ id, label: LABELS[id], href: stepHref(projectId, id) }))
}
