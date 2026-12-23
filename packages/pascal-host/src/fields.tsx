'use client'

import { type ReactNode, useId, useState } from 'react'

interface NumberFieldProps {
  label: string
  unit: string
  value: number
  min: number
  max: number
  hint?: string
  onCommit: (value: number) => void
}

const format = (value: number) => String(Math.round(value * 100) / 100).replace('.', ',')

/** Acepta coma o punto decimal. Null si no es un número dentro del rango. */
export function parseNumber(text: string, min: number, max: number): number | null {
  const clean = text.trim().replace(',', '.')
  if (!/^-?\d+(\.\d+)?$/.test(clean)) return null
  const value = Number(clean)
  return value >= min && value <= max ? value : null
}

/** Campo numérico que aplica al salir o con Enter: mientras se escribe, la escena no salta. */
export function NumberField({ label, unit, value, min, max, hint, onCommit }: NumberFieldProps) {
  const id = useId()
  const [draft, setDraft] = useState<string | null>(null)
  const invalid = draft !== null && parseNumber(draft, min, max) === null

  const commit = () => {
    if (draft === null) return
    const next = parseNumber(draft, min, max)
    if (next === null) return
    setDraft(null)
    if (format(next) !== format(value)) onCommit(next)
  }

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-xs text-tk-text-2">
        {label}
      </label>
      <div className="flex h-9 items-center gap-2 rounded-lg border border-tk-line bg-tk-inset px-3 focus-within:outline-2 focus-within:outline-tk-link">
        <input
          id={id}
          inputMode="decimal"
          className="min-w-0 flex-1 bg-transparent text-sm tabular-nums outline-none"
          value={draft ?? format(value)}
          aria-invalid={invalid}
          aria-describedby={invalid || hint ? `${id}-hint` : undefined}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commit()
            if (e.key === 'Escape') setDraft(null)
          }}
        />
        <span className="text-xs text-tk-dim">{unit}</span>
      </div>
      {invalid || hint ? (
        <span id={`${id}-hint`} className={invalid ? 'text-xs text-red-300' : 'text-xs text-tk-dim'}>
          {invalid ? `Un número entre ${format(min)} y ${format(max)}` : hint}
        </span>
      ) : null}
    </div>
  )
}

/** Bloque con título de los paneles de Tekton. */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-sm font-semibold">{title}</h3>
      {children}
    </section>
  )
}

export function PanelBody({ children }: { children: ReactNode }) {
  return (
    <div data-testid="tekton-panel" className="flex h-full flex-col gap-6 overflow-y-auto p-4 text-tk-text">
      {children}
    </div>
  )
}
