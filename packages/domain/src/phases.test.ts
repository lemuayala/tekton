import { describe, expect, it } from 'vitest'
import { areaByPhase, PHASE_STYLES, Phase } from './phases'

describe('areaByPhase', () => {
  it('suma la superficie de cada fase', () => {
    expect(
      areaByPhase([
        { phase: 'existing', areaM2: 48 },
        { phase: 'existing', areaM2: 48 },
        { phase: 'new', areaM2: 60 },
      ]),
    ).toEqual({ existing: 96, demolish: 0, new: 60 })
  })
})

describe('PHASE_STYLES', () => {
  it('tiene estilo para cada fase', () => {
    for (const phase of Phase.options) expect(PHASE_STYLES[phase].label).not.toBe('')
  })

  it('en papel respeta la convención municipal: negro, amarillo y rojo', () => {
    expect(PHASE_STYLES.existing.paper).toBe('#1C1917')
    expect(PHASE_STYLES.demolish.paper).toBe('#EAB308')
    expect(PHASE_STYLES.new.paper).toBe('#DC2626')
  })
})
