import { describe, expect, it } from 'vitest'
import { createProjectCopy, projectCopyFileName, readProjectCopy } from './project-copy'

const graph = { nodes: { site: { type: 'site' } }, rootNodeIds: ['site'], collections: {} }

describe('copia de un proyecto', () => {
  it('se vuelve a leer igual, con lo que Pascal agregue', () => {
    const copy = createProjectCopy('Mi casa', graph)
    expect(readProjectCopy(JSON.stringify(copy))).toEqual(copy)
    expect(copy.graph).toEqual(graph)
  })

  it.each([
    'no es json',
    '{}',
    'null',
    JSON.stringify({ format: 'otro', version: 1, name: 'x', graph }),
    JSON.stringify({ format: 'tekton', version: 1, name: 'x', graph: { nodes: {}, rootNodeIds: [] } }),
    JSON.stringify({ format: 'tekton', version: 1, name: 'x', graph: { nodes: {}, rootNodeIds: ['falta'] } }),
  ])('rechaza %s', (text) => {
    expect(readProjectCopy(text)).toBeNull()
  })

  it('arma un nombre de archivo válido', () => {
    expect(projectCopyFileName('Mi casa / Ñandú 2')).toBe('mi-casa-nandu-2.tekton.json')
    expect(projectCopyFileName('¿?')).toBe('casa.tekton.json')
  })
})
