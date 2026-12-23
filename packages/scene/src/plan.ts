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

/** Une los tramos seguidos en línea recta: dividir un lado en el editor no cambia ni la forma ni cuál es el frente. */
export function straighten(ring: Ring, frontEdge: number): { ring: Ring; frontEdge: number } {
  const corners = ring.flatMap((_, i) => {
    const before = edgeAt(ring, (i + ring.length - 1) % ring.length)
    const after = edgeAt(ring, i)
    return before && after && dot(before.outward, after.outward) > 1 - 1e-8 ? [] : [i]
  })
  if (corners.length < 3 || corners.length === ring.length) return { ring, frontEdge }
  const start = corners.findLastIndex((i) => i <= frontEdge)
  return {
    ring: corners.flatMap((i) => ring.slice(i, i + 1)),
    frontEdge: start === -1 ? corners.length - 1 : start,
  }
}

export const dot = (a: PlanPoint, b: PlanPoint): number => a[0] * b[0] + a[1] * b[1]
