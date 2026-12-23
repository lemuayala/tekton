import { describe, expect, it } from 'vitest'
import { pascalIconSvg } from './pascal-icons'

describe('pascalIconSvg', () => {
  it('responde un SVG con color propio (en <img> currentColor sería negro)', () => {
    const svg = pascalIconSvg('wall.webp')
    expect(svg).toContain('<svg')
    expect(svg).toContain('#FDBA74')
    expect(svg).not.toContain('currentColor')
  })

  it('un nombre desconocido o malicioso recibe el ícono genérico', () => {
    expect(pascalIconSvg('no-existe.webp')).toBe(pascalIconSvg('cube.webp'))
    expect(pascalIconSvg('constructor')).toBe(pascalIconSvg('cube.webp'))
  })
})
