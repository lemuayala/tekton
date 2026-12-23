import type { ReactNode } from 'react'
import { cn } from './cn'

interface LearnCardProps {
  title: string
  children: ReactNode
  className?: string
}

/** Tarjeta "Para aprender": el concepto de arquitectura justo en el momento en que hace falta. */
export function LearnCard({ title, children, className }: LearnCardProps) {
  return (
    <aside
      className={cn(
        'flex flex-col gap-1 rounded-2xl border border-tk-learn-line bg-tk-learn px-4 py-3.5',
        className,
      )}
    >
      <span className="text-[11px] font-semibold uppercase tracking-wider text-tk-link">Para aprender</span>
      <span className="font-semibold">{title}</span>
      <span className="text-[13px] leading-5 text-tk-text-2">{children}</span>
    </aside>
  )
}
