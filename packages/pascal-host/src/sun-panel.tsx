'use client'

import { useScene } from '@pascal-app/core'
import type { SeasonDay } from '@tekton/domain'
import { type SceneNodes, sunReport } from '@tekton/scene'
import { Button, LearnCard } from '@tekton/ui'
import { useDeferredValue, useMemo, useState } from 'react'
import { PanelBody, Section } from './fields'
import { openPanel } from './panels'

const SEASONS: readonly { id: SeasonDay; label: string }[] = [
  { id: 'winter', label: 'Invierno' },
  { id: 'equinox', label: 'Primavera y otoño' },
  { id: 'summer', label: 'Verano' },
]

const hours = (value: number) => `${value.toLocaleString('es-AR', { maximumFractionDigits: 1 })} h`

/** Panel "Sol": cuánto sol recibe cada lado y cada parte libre del lote, con la sombra de lo construido. */
export function SunPanel() {
  const [season, setSeason] = useState<SeasonDay>('winter')
  // Mientras se arrastra un muro la escena cambia muchas veces por segundo: el cálculo espera a que haya un respiro.
  const nodes = useDeferredValue(useScene((s) => s.nodes)) as unknown as SceneNodes
  const report = useMemo(() => sunReport(nodes), [nodes])

  if (!report) {
    return (
      <PanelBody>
        <Section title="Falta la ubicación">
          <p className="text-sm text-tk-text-2">
            El sol depende de dónde está tu lote y hacia dónde mira. Cargá esos dos datos y volvé.
          </p>
          <Button onClick={() => openPanel('lote')}>Ir a Mi lote</Button>
        </Section>
      </PanelBody>
    )
  }

  const { daylightHours, noonElevationDeg } = report.seasons[season]
  return (
    <PanelBody>
      <fieldset className="flex gap-1 rounded-xl border border-tk-line bg-tk-inset p-1">
        <legend className="sr-only">Época del año</legend>
        {SEASONS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={season === id}
            onClick={() => setSeason(id)}
            className={`min-h-9 flex-1 rounded-lg px-2 text-xs focus-visible:outline-2 focus-visible:outline-tk-link ${
              season === id
                ? 'bg-tk-text font-semibold text-tk-on-accent'
                : 'text-tk-text-2 hover:bg-white/10'
            }`}
          >
            {label}
          </button>
        ))}
      </fieldset>
      <p className="text-sm text-tk-text-2">
        {hours(daylightHours)} de luz. Al mediodía el sol llega a {Math.round(noonElevationDeg)}° de altura.
      </p>

      <Section title="Sol en cada lado de la casa">
        <ul className="flex flex-col gap-2" data-testid="sun-facades">
          {report.facades.map((f) => (
            <li key={f.side} className="flex flex-col gap-1 text-sm">
              <span className="flex justify-between">
                <span>
                  {f.side} <span className="text-tk-dim">({f.cardinal})</span>
                </span>
                <span className="tabular-nums">{hours(f.hours[season])}</span>
              </span>
              <span aria-hidden className="h-1.5 overflow-hidden rounded-full bg-tk-inset">
                <span
                  className="block h-full rounded-full bg-tk-accent"
                  style={{ width: `${Math.min(100, (f.hours[season] / daylightHours) * 100)}%` }}
                />
              </span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-tk-dim">Pared libre, sin nada enfrente.</p>
      </Section>

      <Section title="Sol en el terreno libre">
        <div className="flex flex-col gap-1 text-center text-xs text-tk-dim">
          <span>Fondo</span>
          <ul className="grid grid-cols-3 gap-1" data-testid="sun-zones">
            {['Fondo', 'Medio', 'Frente'].flatMap((row) =>
              report.zones
                .filter((z) => z.row === row)
                .map((z) => {
                  const value = z.hours?.[season]
                  const share = value === undefined ? 0 : value / daylightHours
                  return (
                    <li
                      key={`${z.row}-${z.column}`}
                      className="grid h-12 place-items-center rounded-lg border border-tk-line text-sm text-tk-text tabular-nums"
                      style={{ backgroundColor: `rgb(249 115 22 / ${(share * 0.45).toFixed(2)})` }}
                    >
                      <span className="sr-only">
                        {z.row} {z.column}:{' '}
                      </span>
                      {value === undefined ? 'Casa' : hours(value)}
                    </li>
                  )
                }),
            )}
          </ul>
          <span>Frente (calle)</span>
        </div>
      </Section>

      <Section title="Qué conviene">
        <ul className="flex list-disc flex-col gap-2 pl-4 text-sm text-tk-text-2">
          {report.advice.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <p className="text-xs text-tk-dim">{report.limits}</p>
      </Section>

      <LearnCard title="¿Por qué importa el día más corto?">
        En invierno el sol sube menos y las sombras son más largas. Si un ambiente recibe sol ese día, lo
        recibe todo el año.
      </LearnCard>
    </PanelBody>
  )
}
