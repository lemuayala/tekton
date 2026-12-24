'use client'

import { cardinalName, facadeSunHours, seasonDate, sunDay } from '@tekton/domain'
import type { View } from '@tekton/pascal-host/showcase'
import { cn } from '@tekton/ui'
import type { ReactNode } from 'react'
import { HOURS, PLACE, VIEWS } from './house'
import { Close, Minus, Plus, Sun, TurnLeft, TurnRight } from './icons'

const BEARINGS = [0, 45, 90, 135, 180, 225, 270, 315]
const SHORTEST_DAY = sunDay(PLACE, seasonDate('winter', PLACE.lat), 10)
const EIGHTH = 1 / 8
const CLOSER = 0.8

const clock = (minutes: number) =>
  `${Math.floor(minutes / 60)}:${String(Math.round(minutes % 60)).padStart(2, '0')}`

const hours = (value: number) => value.toLocaleString('es-AR', { maximumFractionDigits: 1 })

/** Lo mismo que calcula el panel "Sol" de la app, para la galería, que da al fondo. */
function gallerySun(bearing: number): string {
  const back = bearing + 180
  const value = hours(facadeSunHours(SHORTEST_DAY, back))
  return `Con el frente al ${cardinalName(bearing).toLowerCase()}, la galería mira al ${cardinalName(back).toLowerCase()}: ${value} h de sol en invierno.`
}

interface HouseControlsProps {
  className?: string | undefined
  exploring: boolean
  minutes: number
  onMinutes: (minutes: number) => void
  bearing: number
  onBearing: (bearing: number) => void
  onView: (view: View) => void
  onTurn: (amount: number) => void
  onZoom: (factor: number) => void
  onLeave: () => void
}

/** Los mandos de la casa en 3D. Todo lo que se hace arrastrando también se puede hacer con estos botones. */
export function HouseControls({
  className,
  exploring,
  minutes,
  onMinutes,
  bearing,
  onBearing,
  onView,
  onTurn,
  onZoom,
  onLeave,
}: HouseControlsProps) {
  return (
    <fieldset
      className={cn(
        'pointer-events-auto flex w-full min-w-0 max-w-5xl flex-col gap-2 rounded-3xl border border-white/15 bg-tk-bg/85 p-3 backdrop-blur-xl',
        className,
      )}
    >
      <legend className="sr-only">Mirar la casa en 3D</legend>
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:gap-4">
        <div className="grid grid-cols-4 gap-1 rounded-full bg-tk-inset p-1">
          {VIEWS.map(({ name, view }) => (
            <button
              key={name}
              type="button"
              onClick={() => onView(view)}
              className="min-h-10 rounded-full px-3 text-sm font-medium text-tk-text hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-tk-link active:bg-white/20"
            >
              {name}
            </button>
          ))}
        </div>
        <label className="flex min-h-11 min-w-0 flex-1 items-center gap-3 px-2">
          <Sun />
          <span className="sr-only">Hora del día</span>
          <input
            type="range"
            min={HOURS.first}
            max={HOURS.last}
            step={HOURS.step}
            value={minutes}
            aria-valuetext={clock(minutes)}
            onChange={(event) => onMinutes(event.target.valueAsNumber)}
            className="h-11 min-w-0 flex-1 cursor-pointer accent-tk-accent"
          />
          <span aria-hidden className="w-11 text-right font-mono text-sm tabular-nums">
            {clock(minutes)}
          </span>
        </label>
        <div className="flex items-center justify-between gap-2">
          <label className="flex min-w-0 items-center gap-2 text-sm">
            <span className="whitespace-nowrap text-tk-text-2">Frente al</span>
            <select
              value={bearing}
              onChange={(event) => onBearing(Number(event.target.value))}
              className="h-10 w-28 min-w-0 cursor-pointer rounded-full border border-white/15 bg-[#1c1917] px-3 text-sm font-medium text-tk-text focus-visible:outline-2 focus-visible:outline-tk-link"
            >
              {BEARINGS.map((value) => (
                <option key={value} value={value}>
                  {cardinalName(value).toLowerCase()}
                </option>
              ))}
            </select>
          </label>
          <div className="flex gap-1">
            <Round label="Girar a la izquierda" onClick={() => onTurn(-EIGHTH)}>
              <TurnLeft />
            </Round>
            <Round label="Girar a la derecha" onClick={() => onTurn(EIGHTH)}>
              <TurnRight />
            </Round>
            <Round label="Alejar" onClick={() => onZoom(1 / CLOSER)}>
              <Minus />
            </Round>
            <Round label="Acercar" onClick={() => onZoom(CLOSER)}>
              <Plus />
            </Round>
          </div>
        </div>
      </div>
      {exploring ? (
        <div className="flex min-h-6 items-center justify-between gap-3 px-2 text-[13px] text-tk-text-2">
          <p aria-live="polite">{gallerySun(bearing)}</p>
          <button
            type="button"
            onClick={onLeave}
            className="flex min-h-8 shrink-0 items-center gap-1 rounded-full px-2 font-medium text-tk-link hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-tk-link"
          >
            <Close />
            Volver
          </button>
        </div>
      ) : null}
    </fieldset>
  )
}

function Round({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="grid size-10 place-items-center rounded-full bg-tk-inset text-tk-text hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-tk-link active:bg-white/20"
    >
      {children}
    </button>
  )
}
