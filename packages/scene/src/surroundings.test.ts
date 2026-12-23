import { computeWallSlabSupport, SlabNode, WallNode } from '@pascal-app/core'
import { describe, expect, it } from 'vitest'
import type { SceneNodes } from './nodes'
import { poolChanges, type Surroundings, surroundingsChanges } from './surroundings'

const lot = (extra: object = {}, building: object = {}): SceneNodes => ({
  site: {
    id: 'site',
    type: 'site',
    frontEdge: 0,
    polygon: {
      points: [
        [-5, -10],
        [5, -10],
        [5, 10],
        [-5, 10],
      ],
    },
  },
  casa: { id: 'casa', type: 'building', parentId: 'site', ...building },
  pb: { id: 'pb', type: 'level', level: 0, parentId: 'casa' },
  ...extra,
})

const neighbors = (input: Surroundings) => surroundingsChanges(lot(), input)?.create ?? []
const pointsOf = (value: unknown) => (Array.isArray(value) ? (value as [number, number][]) : [])

describe('terrenos vecinos', () => {
  it('a la derecha, visto desde la calle, es x negativo; el muro del vecino más alto va afuera', () => {
    const [slab, wall] = neighbors({ right: { levelM: 2.5, wallThicknessM: 0.4 } })
    expect(slab).toMatchObject({ elevation: 2.5, thickness: 2.5, recessed: false, parentId: 'pb' })
    expect(Math.max(...pointsOf(slab?.polygon).map(([x]) => x))).toBeCloseTo(-5.48)
    expect(wall).toMatchObject({ height: 2.5, start: [expect.closeTo(-5.2), expect.any(Number)] })
  })

  it('un vecino más bajo queda hundido, y su muro adentro del lote solo si se pide', () => {
    const only = neighbors({ left: { levelM: -2 } })
    expect(only).toMatchObject([{ type: 'slab', elevation: -2, recessed: true }])
    const [, wall] = neighbors({ left: { levelM: -2, wallHeightM: 0.3 } })
    expect(wall).toMatchObject({ start: [expect.closeTo(4.85), expect.any(Number)] })
  })

  it.each([2.5, -2.5])('el muro nace en el suelo del lote con el vecino a %s m', (levelM) => {
    const nodes = neighbors({ right: { levelM, wallHeightM: 1 }, left: { levelM, wallHeightM: 1 } })
    const slabs = nodes.filter((n) => n.type === 'slab').map((n) => SlabNode.parse(n))
    const walls = nodes.filter((n) => n.type === 'wall').map((n) => WallNode.parse(n))
    expect(
      walls.map(
        ({ start, end, thickness = 0.1 }) =>
          computeWallSlabSupport({ start, end, thickness }, slabs, walls).elevation,
      ),
    ).toEqual([0, 0])
  })

  it('repetir un lado lo reemplaza y null lo saca', () => {
    const drawn = { wall_tekton_vecino_rear: { id: 'wall_tekton_vecino_rear', type: 'wall' } }
    expect(surroundingsChanges(lot(drawn), { rear: null })).toEqual({
      remove: ['wall_tekton_vecino_rear'],
      create: [],
    })
  })
})

describe('pileta', () => {
  it('avisa si no entra en el lote', () => {
    expect(poolChanges(lot(), { center: [0, 5], size: [3, 6] })?.insideLot).toBe(true)
    expect(poolChanges(lot(), { center: [0, 8], size: [3, 6] })?.insideLot).toBe(false)
  })

  it('se dibuja en el lugar del lote aunque el edificio esté corrido y girado', () => {
    const moved = lot({}, { position: [1, 0, 2], rotation: [0, Math.PI / 2, 0] })
    const pool = poolChanges(moved, { center: [2, 5], size: [2, 2] })?.create[0]
    const [corner = [0, 0]] = pointsOf(pool?.polygon)
    // Deshacer con la misma cuenta que usa el editor: x' = px + x·cos + z·sin ; z' = pz − x·sin + z·cos
    expect([1 + corner[1], 2 - corner[0]]).toEqual([expect.closeTo(1), expect.closeTo(4)])
  })
})
