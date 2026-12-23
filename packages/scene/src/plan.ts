import type { PlanPoint } from '@tekton/domain'

export type Ring = readonly PlanPoint[]

const RAD = Math.PI / 180

export function signedArea(ring: Ring): number {
  let sum = 0
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length] ?? p
    sum += p[0] * q[1] - q[0] * p[1]
  })
  return sum / 2
}

export function contains(ring: Ring, [x, z]: PlanPoint): boolean {
  let inside = false
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length] ?? a
    if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside
  })
  return inside
}

/** Ángulo de una dirección en planta, en grados y en sentido horario desde el "arriba" del plano (−z). */
export const planAngleDeg = ([x, z]: PlanPoint): number => Math.atan2(x, -z) / RAD

export const mod360 = (deg: number): number => ((deg % 360) + 360) % 360

/** Un lado del lote visto desde adentro: largo, y dirección hacia afuera. */
export interface Edge {
  a: PlanPoint
  b: PlanPoint
  lengthM: number
  outward: PlanPoint
}

export function edgeAt(ring: Ring, index: number): Edge | null {
  const a = ring[index]
  const b = ring[(index + 1) % ring.length]
  if (!a || !b) return null
  const dx = b[0] - a[0]
  const dz = b[1] - a[1]
  const lengthM = Math.hypot(dx, dz)
  if (lengthM < 1e-6) return null
  // En ejes x derecha / z abajo, un anillo de área positiva va en sentido horario visto de arriba: afuera es (dz, −dx).
  const sign = signedArea(ring) >= 0 ? 1 : -1
  return { a, b, lengthM, outward: [(sign * dz) / lengthM, (-sign * dx) / lengthM] }
}

export const dot = (a: PlanPoint, b: PlanPoint): number => a[0] * b[0] + a[1] * b[1]
