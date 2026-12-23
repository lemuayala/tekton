import { describe, expect, it } from 'vitest'
import {
  daylightHours,
  facadeSunHours,
  noonElevationDeg,
  type Obstacle,
  seasonDate,
  sunDay,
  sunHoursAt,
  sunPosition,
} from './sun'

const point = { lat: -24.2, lng: -65.3 }
const winter = sunDay(point, seasonDate('winter', point.lat))
const summer = sunDay(point, seasonDate('summer', point.lat))

describe('sunPosition', () => {
  it('al mediodía del 21/6 el sol está al norte y a 90 − 24,2 − 23,44 grados', () => {
    expect(noonElevationDeg(winter)).toBeCloseTo(42.36, 1)
    const noon = winter.samples.reduce((a, b) => (b.elevationDeg > a.elevationDeg ? b : a))
    expect(Math.min(noon.azimuthDeg, 360 - noon.azimuthDeg)).toBeLessThan(2)
  })

  it('en el hemisferio norte el sol del mediodía queda al sur', () => {
    const { azimuthDeg } = sunPosition(new Date('2026-06-21T12:00:00Z'), { lat: 51.5, lng: 0 })
    expect(azimuthDeg).toBeGreaterThan(170)
    expect(azimuthDeg).toBeLessThan(190)
  })
})

describe('días del año', () => {
  it('el invierno es en junio en el sur y en diciembre en el norte', () => {
    expect(seasonDate('winter', -24).month).toBe(6)
    expect(seasonDate('winter', 40).month).toBe(12)
  })

  it('en invierno hay menos horas de luz que en verano', () => {
    expect(daylightHours(winter)).toBeGreaterThan(10)
    expect(daylightHours(winter)).toBeLessThan(11)
    expect(daylightHours(summer)).toBeGreaterThan(13)
  })
})

describe('facadeSunHours', () => {
  it('en invierno la fachada norte recibe todo el sol y la sur nada', () => {
    expect(facadeSunHours(winter, 0)).toBeCloseTo(daylightHours(winter), 1)
    expect(facadeSunHours(winter, 180)).toBe(0)
  })

  it('este y oeste se reparten el día', () => {
    expect(facadeSunHours(winter, 90) + facadeSunHours(winter, 270)).toBeCloseTo(daylightHours(winter), 1)
  })
})

describe('sunHoursAt', () => {
  /** Medianera larga de este a oeste, en z = 0. Con norte arriba, el norte es −z. */
  const wall: Obstacle = { a: [-50, 0], b: [50, 0], bottomM: 0, topM: 3 }
  const at = (z: number, northRotationRad = 0) =>
    sunHoursAt(winter, [0, z], { northRotationRad, obstacles: [wall] })

  it('sin obstáculos da todas las horas de luz', () => {
    expect(sunHoursAt(winter, [0, 0], { northRotationRad: 0 })).toBeCloseTo(daylightHours(winter), 5)
  })

  it('pegado al sur de un muro no da el sol; al norte del muro sí', () => {
    expect(at(1)).toBeLessThan(1)
    expect(at(-1)).toBeCloseTo(daylightHours(winter), 1)
  })

  it('la sombra al mediodía termina a altura / tan(elevación): 3 m de muro dan 3,3 m', () => {
    expect(at(3)).toBeLessThan(at(3.6))
    expect(at(30)).toBeGreaterThan(8)
  })

  it('si el norte gira 180°, la sombra cae del otro lado', () => {
    expect(at(-1, Math.PI)).toBeLessThan(1)
    expect(at(1, Math.PI)).toBeCloseTo(daylightHours(winter), 1)
  })

  it('un paño elevado deja pasar el sol por debajo', () => {
    const eave: Obstacle = { ...wall, bottomM: 2.5, topM: 3 }
    expect(sunHoursAt(winter, [0, 1], { northRotationRad: 0, obstacles: [eave] })).toBeGreaterThan(at(1))
  })
})
