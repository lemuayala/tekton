import type { Step } from '@tekton/ui'

export type StepId = 'lote' | 'sol' | 'disenar' | 'llevar'

/** Los cuatro pasos del recorrido, en orden. */
export function projectSteps(projectId: string): readonly (Step & { id: StepId })[] {
  const base = `/proyecto/${projectId}`
  return [
    { id: 'lote', label: 'Mi lote', href: `${base}/lote` },
    { id: 'sol', label: 'Sol y terreno', href: `${base}/sol` },
    { id: 'disenar', label: 'Diseñar', href: base },
    { id: 'llevar', label: 'Llevar al arquitecto', href: `${base}/llevar` },
  ]
}
