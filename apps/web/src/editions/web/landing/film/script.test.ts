import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { GARDEN, HOUSE } from '../house'
import { END, rollFilm, SCENES } from './script'
import { follow } from './track'

const DUSK = 1188
const SCREENS = { computadora: 1.6, celular: 0.46 }

interface Wall {
  type: string
  start: [number, number]
  end: [number, number]
  children: string[]
}
interface Opening {
  type: string
  doorType?: string
  width: number
  position: [number, number, number]
}
const copy = JSON.parse(readFileSync(new URL('../casa-de-muestra.tekton.json', import.meta.url), 'utf8'))
const nodes = copy.graph.nodes as Record<string, Wall & Opening>
const walls = Object.values(nodes).filter((node) => node.type === 'wall')

function eyeAt(aspect: number, at: number): [number, number, number] {
  const { pivot, yaw, pitch, distance } = rollFilm(aspect, DUSK).takeAt(at).view
  const flat = distance * Math.cos(pitch)
  return [
    pivot[0] + flat * Math.sin(yaw),
    pivot[1] + distance * Math.sin(pitch),
    pivot[2] + flat * Math.cos(yaw),
  ]
}

/** Dónde corta un paso de la cámara a una pared, en metros desde su comienzo; null si no la corta. */
function crossing([ax, , az]: number[], [bx, , bz]: number[], { start, end }: Wall): number | null {
  const [dx, dz] = [end[0] - start[0], end[1] - start[1]]
  const [mx, mz] = [(bx ?? 0) - (ax ?? 0), (bz ?? 0) - (az ?? 0)]
  const cross = mx * dz - mz * dx
  if (Math.abs(cross) < 1e-9) return null
  const [ox, oz] = [start[0] - (ax ?? 0), start[1] - (az ?? 0)]
  const t = (ox * dz - oz * dx) / cross
  const u = (ox * mz - oz * mx) / cross
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? u * Math.hypot(dx, dz) : null
}

describe.each(Object.entries(SCREENS))('la película en la %s', (_, aspect) => {
  const steps = Array.from({ length: 1041 }, (_, i) => (i / 1040) * END)

  it('no atraviesa ninguna pared: entra por la puerta abierta y sale por el techo', () => {
    let doors = 0
    for (let i = 1; i < steps.length; i++) {
      const [before, after] = [eyeAt(aspect, steps[i - 1] ?? 0), eyeAt(aspect, steps[i] ?? 0)]
      if (Math.min(before[1], after[1]) > HOUSE.height) continue
      for (const wall of walls) {
        const at = crossing(before, after, wall)
        if (at === null) continue
        const door = wall.children
          .map((id) => nodes[id])
          .find(
            (child) => child?.doorType === 'sliding' && Math.abs(child.position[0] - at) < child.width / 4,
          )
        expect(door, `pantalla ${steps[i]?.toFixed(2)}`).toBeDefined()
        expect(rollFilm(aspect, DUSK).takeAt(steps[i] ?? 0).stage.door).toBeGreaterThan(0.9)
        doors++
      }
    }
    expect(doors).toBe(1)
  })

  it('el techo siempre va por arriba de la cámara mientras sale', () => {
    const film = rollFilm(aspect, DUSK)
    for (const at of steps) {
      const [x, y, z] = eyeAt(aspect, at)
      const over = x > HOUSE.x[0] && x < HOUSE.x[1] && z > HOUSE.z[0] && z < HOUSE.z[1]
      const { roof } = film.takeAt(at).stage
      if (over && roof < 1)
        expect(2.7 + 34 * roof * roof, `pantalla ${at.toFixed(2)}`).toBeGreaterThan(y + 0.3)
    }
  })

  it('el reloj nunca vuelve atrás y da una vuelta entera', () => {
    const film = rollFilm(aspect, DUSK)
    const hours = steps.map((at) => film.takeAt(at).minutes)
    expect(hours.every((value, i) => i === 0 || value >= (hours[i - 1] ?? 0) - 1e-9)).toBe(true)
    expect((hours.at(-1) ?? 0) - (hours[0] ?? 0)).toBeCloseTo(1440)
  })
})

describe('la película', () => {
  it('empieza calzada sobre la foto y termina en el mismo lugar, con la casa entera', () => {
    const film = rollFilm(1.6, DUSK)
    expect(film.takeAt(0).view).toEqual(GARDEN)
    const { view, stage } = film.takeAt(END)
    expect(view.distance).toBeCloseTo(GARDEN.distance)
    expect(Math.cos(view.yaw - GARDEN.yaw)).toBeCloseTo(1)
    expect(stage).toEqual({ door: 0, roof: 0, empty: 0 })
  })

  it('las paredes bajan recién cuando el plano las tapa', () => {
    const film = rollFilm(1.6, DUSK)
    for (let at = 0; at <= END; at += 0.02) {
      if (film.takeAt(at).stage.empty > 0.95) expect(film.planAt(at)).toBeGreaterThan(0.8)
    }
  })

  it('nunca hay dos textos a la vez', () => {
    for (const [i, { shown }] of SCENES.entries()) {
      const next = SCENES[i + 1]
      if (next) expect(shown[3]).toBeLessThanOrEqual(next.shown[0])
    }
  })
})

describe('follow', () => {
  it('pasa por cada valor y nunca se pasa', () => {
    const at = follow([
      [0, 0],
      [1, 5],
      [2, 5],
      [3, 1],
    ])
    expect([at(-1), at(1), at(2), at(9)]).toEqual([0, 5, 5, 1])
    for (let x = 0; x <= 3; x += 0.05) expect(at(x)).toBeLessThan(5.0001)
  })
})
