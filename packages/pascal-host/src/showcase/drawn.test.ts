import { describe, expect, it } from 'vitest'
import { showsMoreThanSky } from './drawn'

const SIDE = 32
const paint = (light: (x: number, y: number) => number, alpha = 255) =>
  Array.from({ length: SIDE * SIDE }, (_, i) => {
    const value = light(i % SIDE, Math.floor(i / SIDE))
    return [value, value, value, alpha]
  }).flat()

describe('showsMoreThanSky', () => {
  it('un cielo que se aclara hacia abajo está vacío', () => {
    expect(
      showsMoreThanSky(
        paint((x, y) => 60 + y * 4 + (x % 3)),
        SIDE,
      ),
    ).toBe(false)
  })
  it('una casa con ventanas prendidas se nota', () => {
    const house = (x: number, y: number) => (y > 18 && y < 26 && x > 8 && x < 14 ? 220 : 60)
    expect(showsMoreThanSky(paint(house), SIDE)).toBe(true)
  })
  it('las nubes de la mitad de arriba no cuentan', () => {
    expect(
      showsMoreThanSky(
        paint((x, y) => (y < 12 && x > 16 ? 200 : 80)),
        SIDE,
      ),
    ).toBe(false)
  })
  it('si el navegador no deja leer el lienzo, no lo descarta', () => {
    expect(
      showsMoreThanSky(
        paint(() => 0, 0),
        SIDE,
      ),
    ).toBe(true)
  })
})
