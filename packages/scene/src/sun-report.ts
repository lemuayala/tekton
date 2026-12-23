import {
  cardinalName,
  daylightHours,
  facadeSunHours,
  noonElevationDeg,
  type PlanPoint,
  type SeasonDay,
  type SunDay,
  seasonDate,
  sunDay,
  sunHoursAt,
} from '@tekton/domain'
import { type LotState, readLot } from './lot'
import { findSite, type SceneNodes } from './nodes'
import { type BuiltScene, readBuilt } from './obstacles'
import { contains, dot, edgeAt, mod360 } from './plan'

export interface SeasonSummary {
  daylightHours: number
  noonElevationDeg: number
}

export interface FacadeSun {
  /** Lado de la casa, visto desde la calle. */
  side: 'Frente' | 'Derecha' | 'Fondo' | 'Izquierda'
  bearingDeg: number
  cardinal: string
  hours: Record<SeasonDay, number>
}

export interface ZoneSun {
  row: 'Frente' | 'Medio' | 'Fondo'
  column: 'Izquierda' | 'Centro' | 'Derecha'
  /** Horas de sol en el suelo, promedio de la zona. Null si está toda construida o fuera del lote. */
  hours: Record<SeasonDay, number> | null
}

export interface SunReport {
  seasons: Record<SeasonDay, SeasonSummary>
  facades: FacadeSun[]
  zones: ZoneSun[]
  advice: string[]
  /** Lo que el cálculo no tiene en cuenta: se muestra siempre junto al resultado. */
  limits: string
}

const SEASONS = ['winter', 'equinox', 'summer'] as const
const SIDES = ['Frente', 'Derecha', 'Fondo', 'Izquierda'] as const
const SIDE_NAMES = {
  Frente: 'el frente',
  Derecha: 'la derecha',
  Fondo: 'el fondo',
  Izquierda: 'la izquierda',
} as const
const ROWS = ['Frente', 'Medio', 'Fondo'] as const
const COLUMNS = ['Izquierda', 'Centro', 'Derecha'] as const
const SAMPLES_PER_ZONE = 4

export const SUN_LIMITS =
  'Horas de sol directo con cielo despejado y suelo plano. Cuenta la sombra de muros y cercos de la escena; no cuenta techos, árboles, cerros, el desnivel ni vecinos que no estén dibujados.'

const es = (n: number): string => String(n).replace('.', ',')
const round1 = (n: number): number => Math.round(n * 10) / 10

function bySeason<T>(days: Record<SeasonDay, SunDay>, read: (day: SunDay) => T): Record<SeasonDay, T> {
  return { winter: read(days.winter), equinox: read(days.equinox), summer: read(days.summer) }
}

/** Analiza el sol del lote. Null si falta la ubicación o la orientación: sin ellas el resultado sería inventado. */
export function sunReport(nodes: SceneNodes): SunReport | null {
  const site = findSite(nodes)
  if (!site) return null
  const lot = readLot(site)
  const point = lot.location
  if (!point || !lot.orientationSet) return null
  const days = Object.fromEntries(
    SEASONS.map((s) => [s, sunDay(point, seasonDate(s, point.lat), 10)]),
  ) as Record<SeasonDay, SunDay>

  const facades = SIDES.map((side, i): FacadeSun => {
    // Desde la calle, mirando el lote: el lado derecho queda a 270° del frente en sentido horario.
    const bearingDeg = mod360(lot.frontBearingDeg - i * 90)
    return {
      side,
      bearingDeg: round1(bearingDeg),
      cardinal: cardinalName(bearingDeg),
      hours: bySeason(days, (d) => round1(facadeSunHours(d, bearingDeg))),
    }
  })
  const zones = zoneSun(lot, readBuilt(nodes), days)
  return {
    seasons: bySeason(days, (d) => ({
      daylightHours: round1(daylightHours(d)),
      noonElevationDeg: round1(noonElevationDeg(d)),
    })),
    facades,
    zones,
    advice: adviceFor(facades, zones),
    limits: SUN_LIMITS,
  }
}

function zoneSun(lot: LotState, built: BuiltScene, days: Record<SeasonDay, SunDay>): ZoneSun[] {
  const edge = edgeAt(lot.polygon, lot.frontEdge)
  if (!edge) return []
  const inward: PlanPoint = [-edge.outward[0], -edge.outward[1]]
  const right: PlanPoint = [-inward[1], inward[0]]
  const u = lot.polygon.map((p) => dot(p, right))
  const v = lot.polygon.map((p) => dot(p, inward))
  const [minU, minV] = [Math.min(...u), Math.min(...v)]
  const [spanU, spanV] = [Math.max(...u) - minU, Math.max(...v) - minV]
  const at = (fu: number, fv: number): PlanPoint => {
    const a = minU + fu * spanU
    const b = minV + fv * spanV
    return [a * right[0] + b * inward[0], a * right[1] + b * inward[1]]
  }
  const options = { northRotationRad: lot.northRotationRad, obstacles: built.obstacles }

  return ROWS.flatMap((row, r) =>
    COLUMNS.map((column, c): ZoneSun => {
      const free: PlanPoint[] = []
      for (let i = 0; i < SAMPLES_PER_ZONE; i++) {
        for (let j = 0; j < SAMPLES_PER_ZONE; j++) {
          const p = at((c + (i + 0.5) / SAMPLES_PER_ZONE) / 3, (r + (j + 0.5) / SAMPLES_PER_ZONE) / 3)
          if (contains(lot.polygon, p) && !built.footprints.some((f) => contains(f, p))) free.push(p)
        }
      }
      if (free.length === 0) return { row, column, hours: null }
      const mean = (day: SunDay) =>
        free.reduce((sum, p) => sum + sunHoursAt(day, p, options), 0) / free.length
      return { row, column, hours: bySeason(days, (d) => round1(mean(d))) }
    }),
  )
}

/** Consejos que salen de los números, con criterio general de diseño: orientan, no reemplazan al profesional. */
function adviceFor(facades: FacadeSun[], zones: ZoneSun[]): string[] {
  const byWinter = [...facades].sort((a, b) => b.hours.winter - a.hours.winter)
  const best = byWinter[0]
  const worst = byWinter.at(-1)
  const advice: string[] = []
  const name = (f: FacadeSun) => `${SIDE_NAMES[f.side]} (${f.cardinal.toLowerCase()})`
  if (best && worst) {
    advice.push(
      `En invierno el lado con más sol es ${name(best)}, ${es(best.hours.winter)} h: conviene para estar, comedor y dormitorios.`,
      `El que menos recibe es ${name(worst)}, ${es(worst.hours.winter)} h: sirve para baño, lavadero, depósito y circulación.`,
    )
  }
  const west = facades.find((f) => Math.abs(f.bearingDeg - 270) <= 45)
  if (west) {
    advice.push(
      `Hacia ${name(west)} pega el sol de la tarde en verano, ${es(west.hours.summer)} h: pocas aberturas, o con alero, parasol o árboles.`,
    )
  }
  const open = zones.filter((z): z is ZoneSun & { hours: Record<SeasonDay, number> } => z.hours !== null)
  const sunniest = open.reduce<(typeof open)[number] | undefined>(
    (top, z) => (!top || z.hours.winter > top.hours.winter ? z : top),
    undefined,
  )
  const darkest = Math.min(...open.map((z) => z.hours.winter))
  if (sunniest && sunniest.hours.winter - darkest >= 0.5) {
    advice.push(
      `La parte libre con más sol en invierno es ${sunniest.row.toLowerCase()} ${sunniest.column.toLowerCase()} (${es(sunniest.hours.winter)} h; la más sombría, ${es(darkest)} h): buen lugar para patio o huerta.`,
    )
  }
  return advice
}
