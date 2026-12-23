import type { GeoPoint } from './lot'

/**
 * Sol: dónde está, cuánto le da a cada fachada y a cada punto del lote. Todo puro y sin Three.js, así lo usan igual
 * la pantalla, las pruebas y la IA.
 *
 * La posición sale de las fórmulas de la NOAA (Meeus, baja precisión: ~0,01°), las mismas que dibujan el sol en Pascal
 * (`viewer/lib/daylight/solar.ts`, MIT). Las horas son "hora solar media": 12:00 es cerca del mediodía del lugar.
 */

const RAD = Math.PI / 180
const MINUTES_PER_DAY = 1440

export interface SunPosition {
  /** Rumbo de brújula desde el norte verdadero, en grados (90 = este). */
  azimuthDeg: number
  /** Altura sobre el horizonte, en grados. */
  elevationDeg: number
}

export function sunPosition(date: Date, { lat, lng }: GeoPoint): SunPosition {
  const julianDay = date.getTime() / 86_400_000 + 2_440_587.5
  const t = (julianDay - 2_451_545) / 36_525
  const meanLongitude = (280.46646 + t * (36_000.76983 + t * 0.0003032)) % 360
  const anomaly = 357.52911 + t * (35_999.05029 - 0.0001537 * t)
  const eccentricity = 0.016708634 - t * (0.000042037 + 0.0000001267 * t)
  const center =
    Math.sin(anomaly * RAD) * (1.914602 - t * (0.004817 + 0.000014 * t)) +
    Math.sin(2 * anomaly * RAD) * (0.019993 - 0.000101 * t) +
    Math.sin(3 * anomaly * RAD) * 0.000289
  const omega = 125.04 - 1934.136 * t
  const lambda = meanLongitude + center - 0.00569 - 0.00478 * Math.sin(omega * RAD)
  const obliquity =
    23 +
    (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60 +
    0.00256 * Math.cos(omega * RAD)
  const declination = Math.asin(Math.sin(obliquity * RAD) * Math.sin(lambda * RAD))
  const y = Math.tan((obliquity / 2) * RAD) ** 2
  const equationOfTime =
    (4 / RAD) *
    (y * Math.sin(2 * meanLongitude * RAD) -
      2 * eccentricity * Math.sin(anomaly * RAD) +
      4 * eccentricity * y * Math.sin(anomaly * RAD) * Math.cos(2 * meanLongitude * RAD) -
      0.5 * y * y * Math.sin(4 * meanLongitude * RAD) -
      1.25 * eccentricity * eccentricity * Math.sin(2 * anomaly * RAD))
  const utcMinutes = date.getUTCHours() * 60 + date.getUTCMinutes() + date.getUTCSeconds() / 60
  const solarTime = mod(utcMinutes + equationOfTime + 4 * lng, MINUTES_PER_DAY)
  const hourAngle = (solarTime / 4 - 180) * RAD
  const phi = lat * RAD
  const cosZenith =
    Math.sin(phi) * Math.sin(declination) + Math.cos(phi) * Math.cos(declination) * Math.cos(hourAngle)
  const elevationDeg = 90 - Math.acos(Math.min(1, Math.max(-1, cosZenith))) / RAD
  const azimuthDeg = mod(
    Math.atan2(
      Math.sin(hourAngle),
      Math.cos(hourAngle) * Math.sin(phi) - Math.tan(declination) * Math.cos(phi),
    ) /
      RAD +
      180,
    360,
  )
  return { azimuthDeg, elevationDeg }
}

function mod(value: number, n: number): number {
  return ((value % n) + n) % n
}

export type SeasonDay = 'winter' | 'equinox' | 'summer'

/** Los tres días que resumen el año. En el hemisferio sur el invierno cae en junio. */
export function seasonDate(
  season: SeasonDay,
  lat: number,
  year = 2026,
): { year: number; month: number; day: number } {
  if (season === 'equinox') return { year, month: 9, day: 21 }
  const june = lat < 0 ? 'winter' : 'summer'
  return season === june ? { year, month: 6, day: 21 } : { year, month: 12, day: 21 }
}

export interface SunSample extends SunPosition {
  /** Minutos desde la medianoche en hora solar media del lugar. */
  minutes: number
}

export interface SunDay {
  stepMinutes: number
  samples: readonly SunSample[]
}

/** El recorrido del sol en un día: solo los momentos en que está sobre el horizonte. */
export function sunDay(
  point: GeoPoint,
  date: { year: number; month: number; day: number },
  stepMinutes = 5,
): SunDay {
  const midnight = Date.UTC(date.year, date.month - 1, date.day) - (point.lng / 15) * 3_600_000
  const samples: SunSample[] = []
  // Se mira el medio de cada intervalo: así la suma de intervalos da las horas sin sesgo.
  for (let minutes = stepMinutes / 2; minutes < MINUTES_PER_DAY; minutes += stepMinutes) {
    const position = sunPosition(new Date(midnight + minutes * 60_000), point)
    if (position.elevationDeg > 0) samples.push({ minutes, ...position })
  }
  return { stepMinutes, samples }
}

const hoursOf = (day: SunDay, count: number) => (count * day.stepMinutes) / 60

export const daylightHours = (day: SunDay): number => hoursOf(day, day.samples.length)

export const noonElevationDeg = (day: SunDay): number =>
  day.samples.reduce((max, s) => Math.max(max, s.elevationDeg), 0)

/** Horas de sol directo sobre una pared sin nada enfrente, según hacia dónde mira. */
export function facadeSunHours(day: SunDay, bearingDeg: number): number {
  const lit = day.samples.filter((s) => Math.cos((s.azimuthDeg - bearingDeg) * RAD) > 1e-6)
  return hoursOf(day, lit.length)
}

/** Punto en planta, en metros: x hacia la derecha y z hacia abajo, como en Pascal. */
export type PlanPoint = readonly [x: number, z: number]

/** Algo que hace sombra: un paño vertical de `a` a `b`, entre dos alturas sobre el suelo del lote. */
export interface Obstacle {
  a: PlanPoint
  b: PlanPoint
  bottomM: number
  topM: number
}

/** Si el paño tapa al sol visto desde `point` a la altura `eyeM`. */
function blocks(point: PlanPoint, eyeM: number, dir: PlanPoint, tanElevation: number, o: Obstacle): boolean {
  const ex = o.b[0] - o.a[0]
  const ez = o.b[1] - o.a[1]
  const det = ex * dir[1] - ez * dir[0]
  if (Math.abs(det) < 1e-9) return false
  const px = o.a[0] - point[0]
  const pz = o.a[1] - point[1]
  const distance = (ex * pz - ez * px) / det
  const along = (dir[0] * pz - dir[1] * px) / det
  if (distance <= 1e-6 || along < 0 || along > 1) return false
  const height = eyeM + distance * tanElevation
  return height >= o.bottomM && height < o.topM
}

export interface SunAtOptions {
  /** Rotación del norte respecto del "arriba" del plano, en radianes (`site.northRotation`). */
  northRotationRad: number
  obstacles?: readonly Obstacle[]
  /** Altura del punto sobre el suelo, en metros. */
  heightM?: number
}

/** Horas de sol directo en un punto, descontando la sombra de los obstáculos. */
export function sunHoursAt(day: SunDay, point: PlanPoint, options: SunAtOptions): number {
  const { northRotationRad: north, obstacles = [], heightM = 0 } = options
  let lit = 0
  for (const sample of day.samples) {
    const angle = sample.azimuthDeg * RAD + north
    const dir: PlanPoint = [Math.sin(angle), -Math.cos(angle)]
    const tan = Math.tan(sample.elevationDeg * RAD)
    if (!obstacles.some((o) => blocks(point, heightM, dir, tan, o))) lit++
  }
  return hoursOf(day, lit)
}
