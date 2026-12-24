import { describe, expect, it } from 'vitest'
import {
  cameraPosition,
  closest,
  type Footprint,
  fitWidth,
  layDown,
  lensOf,
  nearestYaw,
  settle,
  turn,
  type View,
  zoom,
} from './camera'

const house: Footprint = { x: [-7, 7], z: [-8, 4], height: 3.2 }
const garden: View = { pivot: [0, 1.3, 1], yaw: 0, pitch: 0.05, distance: 13 }
const living: View = { pivot: [0, 1.6, -5], yaw: 0, pitch: 0, distance: 0.3, inside: true }

const isOutside = ([x, y, z]: readonly [number, number, number]) =>
  x < house.x[0] || x > house.x[1] || z < house.z[0] || z > house.z[1] || y > house.height

describe('la cámara de la portada', () => {
  it('no atraviesa la casa por más que se acerque, desde ningún lado ni altura', () => {
    for (let yaw = -Math.PI; yaw < Math.PI; yaw += 0.2) {
      for (const pitch of [-1, 0, 0.3, 0.8, 1.2, 3]) {
        const near = settle({ ...garden, yaw, pitch, distance: 0.1 }, house)
        expect(isOutside(cameraPosition(near)), `lado ${yaw}, altura ${pitch}`).toBe(true)
      }
    }
  })

  it('no baja del piso ni se va lejísimos', () => {
    const far = settle({ ...garden, pitch: -2, distance: 900 }, house)
    expect(cameraPosition(far)[1]).toBeGreaterThan(garden.pivot[1])
    expect(far.distance).toBeLessThan(60)
  })

  it('al arrastrar a la derecha, la casa va a la derecha; adentro, la mirada va a la izquierda', () => {
    // Afuera, para que la casa gire a la derecha la cámara va a la izquierda (x negativo).
    expect(cameraPosition(turn(garden, 0.1, 0, house))[0]).toBeLessThan(0)
    // Adentro mira hacia -z: correr la mirada a la izquierda es mirar hacia x negativo, con la cámara en x positivo.
    expect(cameraPosition(turn(living, 0.1, 0, house))[0]).toBeGreaterThan(0)
  })

  it('al dar la vuelta entera no se mete encima de la casa y vuelve al mismo lugar', () => {
    let view = garden
    for (let i = 0; i < 24; i++) {
      view = turn(view, 1 / 24, 0, house)
      const [x, , z] = cameraPosition(view)
      const gap = Math.hypot(
        Math.max(house.x[0] - x, 0, x - house.x[1]),
        Math.max(house.z[0] - z, 0, z - house.z[1]),
      )
      expect(gap, `paso ${i}`).toBeGreaterThan(5)
    }
    expect(view.distance).toBeCloseTo(garden.distance)
  })

  it('al arrastrar hacia abajo, se ve lo de más arriba', () => {
    expect(turn(garden, 0, 0.1, house).pitch).toBeGreaterThan(garden.pitch)
    // Adentro la cámara baja respecto del punto de giro, y así mira hacia arriba.
    expect(turn(living, 0, 0.1, house).pitch).toBeLessThan(living.pitch)
  })

  it('adentro no hay zoom', () => {
    expect(zoom(living, 0.5)).toEqual(living)
    expect(zoom(garden, 0.5).distance).toBe(6.5)
    expect(closest(garden, house)).toBeLessThan(6.5)
  })

  it('en pantallas angostas mira de más lejos, y en anchas no cambia', () => {
    expect(fitWidth(garden, 0.46).distance).toBeGreaterThan(garden.distance)
    expect(fitWidth(garden, 1.6)).toEqual(garden)
  })

  it('cambia de vista por el camino corto', () => {
    expect(nearestYaw(3, -3)).toBeCloseTo(2 * Math.PI - 3)
    expect(nearestYaw(0.1, 0.4)).toBeCloseTo(0.4)
  })

  it('calza el lente sobre la foto', () => {
    const photo = { width: 1000, height: 600, focal: 650, axisBelowCenter: 0, tilt: 0 }
    // Sin recorte: el eje queda en el centro.
    expect(lensOf(photo, 1000, 600).tilt).toBeCloseTo(0)
    // La foto se corta arriba, así que su eje queda en la mitad de arriba: hay que mirar más abajo.
    expect(lensOf(photo, 1000, 400).tilt).toBeLessThan(0)
    // Con los mandos abajo, la casa sube: hay que mirar más abajo.
    expect(lensOf(photo, 1000, 600, { top: 60, bottom: 200 }).tilt).toBeLessThan(0)
    // Al doble de tamaño, el mismo ángulo de visión.
    expect(lensOf(photo, 2000, 1200).fov).toBeCloseTo(lensOf(photo, 1000, 600).fov)
  })
})

describe('layDown', () => {
  /** Dónde cae un punto de la hoja, como lo calcula el navegador. */
  const place = (transform: string, u: number, v: number) => {
    const m = transform.slice(9, -1).split(',').map(Number)
    const at = (row: number) => (m[row] ?? 0) * u + (m[row + 4] ?? 0) * v + (m[row + 12] ?? 0)
    return [at(0) / at(3), at(1) / at(3)]
  }
  const sheet = { corner: [10, 0, 10], across: [-0.1, 0, 0], down: [0, 0, -0.1] } as const
  const above = { pivot: [0, 0, 0], yaw: Math.PI, pitch: 1.5, distance: 25 } as const

  it('pone el punto de giro en el centro de la pantalla', () => {
    const [x, y] = place(layDown(sheet, above, { fov: 50, tilt: 0 }, 1200, 800), 100, 100)
    expect(x).toBeCloseTo(600)
    expect(y).toBeCloseTo(400)
  })

  it('desde arriba, con el norte arriba y a escala', () => {
    const transform = layDown(sheet, above, { fov: 50, tilt: 0 }, 1200, 800)
    const [x, y] = place(transform, 110, 100)
    expect(x).toBeCloseTo(600 + 400 / Math.tan((25 * Math.PI) / 180) / 25, 0)
    expect(y).toBeCloseTo(400)
    expect(place(transform, 100, 110)[1]).toBeGreaterThan(400)
  })
})
