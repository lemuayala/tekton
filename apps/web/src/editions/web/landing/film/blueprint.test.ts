import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { WALLS } from './blueprint'

interface Node {
  type: string
  doorType?: string
  width: number
  position: number[]
  start: number[]
  end: number[]
  children: string[]
}

it('el plano de la portada es el de la casa de muestra', () => {
  const copy = JSON.parse(readFileSync(new URL('../casa-de-muestra.tekton.json', import.meta.url), 'utf8'))
  const nodes = copy.graph.nodes as Record<string, Node>
  const round = (value: number) => Math.round(value * 100) / 100
  const walls = Object.values(nodes)
    .filter((node) => node.type === 'wall')
    .map(({ start, end, children }) => ({
      from: start,
      to: end,
      openings: children.map((id) => {
        const { type, doorType, position, width } = nodes[id] as Node
        const kind = type === 'window' ? 'ventana' : doorType === 'sliding' ? 'corrediza' : 'puerta'
        return [kind, round(position[0] ?? 0), width]
      }),
    }))
  expect(WALLS).toEqual(walls)
})
