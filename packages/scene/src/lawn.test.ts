import { describe, expect, it } from 'vitest'
import { lawnChanges, refreshLawn } from './lawn'
import { lotPatch, readLot } from './lot'
import type { SceneNodeLike, SceneNodes } from './nodes'
import { readBuilt } from './obstacles'

const site = (points: number[][], extra: object = {}): SceneNodeLike => ({
  id: 'site',
  type: 'site',
  polygon: { type: 'polygon', points },
  ...extra,
})
const RECT = [
  [-7.5, -10],
  [7.5, -10],
  [7.5, 10],
  [-7.5, 10],
]
const pool = (x: number): SceneNodeLike => ({
  id: `pileta${x}`,
  type: 'slab',
  parentId: 'pb',
  recessed: true,
  polygon: [
    [x, 4],
    [x + 3, 4],
    [x + 3, 9],
    [x, 9],
  ],
})
const scene = (...extra: SceneNodeLike[]): SceneNodes =>
  Object.fromEntries(
    [
      site(RECT),
      { id: 'casa', type: 'building', parentId: 'site' },
      { id: 'pb', type: 'level', level: 0, parentId: 'casa' },
      ...extra,
    ].map((n) => [n.id, n]),
  )

describe('pasto', () => {
  it('cubre todo el lote y deja el hueco solo de las piletas de adentro', () => {
    const [lawn] = lawnChanges(scene(pool(-5), pool(8)))?.create ?? []
    expect(lawn).toMatchObject({ polygon: RECT, holes: [pool(-5).polygon] })
  })

  it('no cuenta como construido: el sol del patio se sigue midiendo', () => {
    const lawn = lawnChanges(scene())?.create ?? []
    expect(readBuilt(scene(...lawn)).footprints).toEqual([])
  })

  it('se rehace solo si ya estaba', () => {
    expect(refreshLawn(scene())).toBeNull()
    const lawn = lawnChanges(scene())?.create ?? []
    expect(refreshLawn(scene(...lawn))).toMatchObject({ remove: ['slab_tekton_pasto'], create: [{}] })
  })
})

describe('un lado partido en el editor', () => {
  const split = site([[-7.5, -10], [0, -10], ...RECT.slice(1)], { northRotation: 1 })

  it.each([0, 1])('sigue siendo un lote de 15 × 20 con el frente en el tramo %i', (frontEdge) => {
    expect(readLot({ ...split, frontEdge })).toMatchObject({ frontageM: 15, depthM: 20, rectangular: true })
  })

  it('cambiar el rumbo guarda juntos el frente y las esquinas', () => {
    const patch = lotPatch({ ...split, frontEdge: 1 }, { frontBearingDeg: 287 })
    expect(readLot({ ...split, ...patch }).frontBearingDeg).toBeCloseTo(287)
  })
})

it('guarda el lugar sin perder las coordenadas', () => {
  const located = { ...site(RECT), ...lotPatch(site(RECT), { location: { lat: -24.2, lng: -65.3 } }) }
  const named = { ...located, ...lotPatch(located, { place: 'Jujuy, Argentina' }) }
  expect(readLot(named)).toMatchObject({ place: 'Jujuy, Argentina', location: { lat: -24.2, lng: -65.3 } })
})
