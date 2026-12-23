import { z } from 'zod'

/** Fase de obra de un elemento, como se marca en los planos municipales argentinos. */
export const Phase = z.enum(['existing', 'demolish', 'new'])
export type Phase = z.infer<typeof Phase>

export interface PhaseStyle {
  label: string
  /** Color en papel (PDF para el arquitecto): convención municipal. */
  paper: string
  /** Color en pantalla oscura: lo existente pasa a blanco para leerse sobre fondo negro. */
  screenDark: string
}

export const PHASE_STYLES: Readonly<Record<Phase, PhaseStyle>> = {
  existing: { label: 'Existente', paper: '#1C1917', screenDark: '#E7E5E4' },
  demolish: { label: 'A demoler', paper: '#EAB308', screenDark: '#FACC15' },
  new: { label: 'A construir', paper: '#DC2626', screenDark: '#F87171' },
}

export interface PhasedArea {
  phase: Phase
  areaM2: number
}

/** Suma de superficie por fase, para el resumen de "Fases" y la carátula del PDF. */
export function areaByPhase(items: readonly PhasedArea[]): Record<Phase, number> {
  const totals: Record<Phase, number> = { existing: 0, demolish: 0, new: 0 }
  for (const item of items) totals[item.phase] += item.areaM2
  return totals
}
