import { describe, expect, it } from 'vitest'
import { panelOf, parseStep, projectSteps, stepOf } from './steps'

describe('pasos', () => {
  it('van en el orden del recorrido y todos quedan en la misma página', () => {
    const steps = projectSteps('abc')
    expect(steps.map((s) => s.id)).toEqual(['lote', 'disenar', 'sol', 'ia', 'llevar'])
    for (const step of steps) expect(step.href.split('?')[0]).toBe('/proyecto/abc')
  })

  it('un paso abre su panel y ese panel marca su paso', () => {
    for (const { id } of projectSteps('abc')) expect(stepOf(panelOf(id))).toBe(id)
  })

  it('pintar u objetos siguen siendo parte de diseñar', () => {
    expect(stepOf('paint')).toBe('disenar')
    expect(stepOf('items')).toBe('disenar')
  })

  it('un paso desconocido abre en Diseñar', () => {
    expect(parseStep('sol')).toBe('sol')
    expect(parseStep('otro')).toBe('disenar')
    expect(parseStep(undefined)).toBe('disenar')
  })
})
