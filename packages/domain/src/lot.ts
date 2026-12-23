import { z } from 'zod'

/** Coordenadas geográficas en grados decimales (WGS84). */
export const GeoPoint = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
})
export type GeoPoint = z.infer<typeof GeoPoint>

/**
 * El lote rectangular que carga el dueño en "Mi lote".
 * `frontBearingDeg` es hacia dónde mira el frente, en grados de brújula (0 = norte, 90 = este).
 */
export const Lot = z.object({
  location: GeoPoint,
  frontageM: z.number().positive().max(500),
  depthM: z.number().positive().max(500),
  frontBearingDeg: z.number().min(0).lt(360),
})
export type Lot = z.infer<typeof Lot>

export function lotAreaM2(lot: Lot): number {
  return lot.frontageM * lot.depthM
}

/**
 * Rotación del norte verdadero respecto del "arriba" del plano de Pascal (−z), en radianes y en sentido horario,
 * que es como la guarda `site.northRotation`. Si el frente mira al norte, el plano ya está alineado: 0.
 */
export function northRotationRad(lot: Pick<Lot, 'frontBearingDeg'>): number {
  const rad = (-lot.frontBearingDeg * Math.PI) / 180
  const full = 2 * Math.PI
  return ((rad % full) + full) % full
}

const CARDINALS = ['Norte', 'Noreste', 'Este', 'Sureste', 'Sur', 'Suroeste', 'Oeste', 'Noroeste'] as const
export type Cardinal = (typeof CARDINALS)[number]

/** Nombre del punto cardinal más cercano a un rumbo, para mostrarle al dueño. */
export function cardinalName(bearingDeg: number): Cardinal {
  const normalized = ((bearingDeg % 360) + 360) % 360
  const index = Math.round(normalized / 45) % 8
  return CARDINALS[index] ?? 'Norte'
}
