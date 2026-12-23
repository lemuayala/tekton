import { describe, expect, it } from 'vitest'
import { toRioplatense } from './es-ar'

describe('toRioplatense', () => {
  it.each([
    ['muros · suelo · techo', 'muros · piso · cielorraso'],
    ['Altura de la cubierta', 'Altura del techo'],
    ['Reintentar la geometría del tejado', 'Reintentar la geometría del techo'],
    ['Estancias', 'Ambientes'],
    ['Colocar dentro de la estancia', 'Colocar dentro del ambiente'],
    ['Colocar puerta en una valla', 'Colocar puerta en un cerco'],
    ['no está disponible en vallas curvas', 'no está disponible en cercos curvos'],
    ['Cubierta a dos aguas', 'Techo a dos aguas'],
    ['una cubierta para la casa', 'un techo para la casa'],
    ['Elige una forma para empezar.', 'Elegí una forma para empezar.'],
    ['El muro se vuelve invisible', 'El muro se vuelve invisible'],
  ])('%s → %s', (from, to) => {
    expect(toRioplatense(from)).toBe(to)
  })

  it('no toca variables ni selectores ICU', () => {
    expect(toRioplatense('{role, select, room {Color de la estancia} other {Color de la zona}}')).toBe(
      '{role, select, room {Color del ambiente} other {Color de la zona}}',
    )
  })
})
