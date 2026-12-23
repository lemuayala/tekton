import { describe, expect, it } from 'vitest'
import { cardinalName, Lot, lotAreaM2, northRotationRad } from './lot'

const lote = Lot.parse({
  location: { lat: -24.2, lng: -65.3 },
  frontageM: 20,
  depthM: 30,
  frontBearingDeg: 0,
})

describe('Lot', () => {
  it('calcula la superficie del lote', () => {
    expect(lotAreaM2(lote)).toBe(600)
  })

  it('rechaza medidas imposibles', () => {
    expect(() => Lot.parse({ ...lote, frontageM: 0 })).toThrow()
    expect(() => Lot.parse({ ...lote, location: { lat: -95, lng: 0 } })).toThrow()
    expect(() => Lot.parse({ ...lote, frontBearingDeg: 360 })).toThrow()
  })
})

describe('northRotationRad', () => {
  it.each([
    [0, 0],
    [90, (3 * Math.PI) / 2],
    [180, Math.PI],
    [270, Math.PI / 2],
  ])('frente a %i° da una rotación del norte de %f rad', (bearing, expected) => {
    expect(northRotationRad({ frontBearingDeg: bearing })).toBeCloseTo(expected, 10)
  })
})

describe('cardinalName', () => {
  it.each([
    [0, 'Norte'],
    [44, 'Noreste'],
    [180, 'Sur'],
    [-90, 'Oeste'],
    [359, 'Norte'],
  ] as const)('%i° es %s', (bearing, name) => {
    expect(cardinalName(bearing)).toBe(name)
  })
})
