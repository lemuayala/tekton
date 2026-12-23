import type { ReactNode } from 'react'
import { cn } from './cn'

export interface Step {
  id: string
  label: string
  href: string
}

interface StepNavProps {
  steps: readonly Step[]
  current: string
  /** Para usar el Link del framework (Next) sin que @tekton/ui dependa de él. */
  renderLink?: (
    step: Step,
    props: { className: string; 'aria-current'?: 'page'; children: ReactNode },
  ) => ReactNode
}

/** Navegación de los cuatro pasos (Mi lote → Sol y terreno → Diseñar → Llevar al arquitecto). */
export function StepNav({ steps, current, renderLink }: StepNavProps) {
  return (
    <nav
      aria-label="Pasos"
      className="tk-glass flex flex-wrap gap-0.5 rounded-full border border-tk-line bg-tk-panel-soft p-1 shadow-xl backdrop-blur-xl"
    >
      {steps.map((step) => {
        const active = step.id === current
        const className = cn(
          'flex h-9 items-center rounded-full px-4 text-[13px] no-underline transition',
          active ? 'bg-tk-text font-semibold text-tk-on-accent' : 'text-tk-text-2 hover:bg-white/10',
        )
        const props = {
          className,
          children: step.label,
          ...(active ? { 'aria-current': 'page' as const } : {}),
        }
        return renderLink ? (
          <span key={step.id}>{renderLink(step, props)}</span>
        ) : (
          <a key={step.id} href={step.href} {...props} />
        )
      })}
    </nav>
  )
}
