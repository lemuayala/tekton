import { decodeTerrainField, heightAt, SiteNode } from '@pascal-app/core'
import { describe, expect, it } from 'vitest'
import { lotPatch, readBuilt, readLot, type SceneNodeLike, type SceneNodes, sunReport } from './index'

const location = { lat: -24.2, lng: -65.3 }
const emptySite = { id: 'site_1', type: 'site' } satisfies SceneNodeLike

/** Aplica el cambio y pasa el resultado por el esquema de Pascal: si lo rechaza, la escena no abriría. */
function apply(site: SceneNodeLike, change: Parameters<typeof lotPatch>[1]): SceneNodeLike {
  return SiteNode.parse({ ...site, ...lotPatch(site, change) }) as unknown as SceneNodeLike
}

describe('lote', () => {
  it('lo que se escribe se vuelve a leer igual', () => {
    const lot = readLot(
      apply(emptySite, {
        location,
        frontageM: 12,
        depthM: 30,
        frontBearingDeg: 135,
        setbacks: { front: 3, rear: 4, side: 0 },
      }),
    )
    expect(lot).toMatchObject({ location, rectangular: true, setbacks: { front: 3, rear: 4, side: 0 } })
    expect(lot.frontageM).toBeCloseTo(12)
    expect(lot.depthM).toBeCloseTo(30)
    expect(lot.areaM2).toBeCloseTo(360)
    expect(lot.frontBearingDeg).toBeCloseTo(135)
  })

  it('cambiar las medidas no cambia hacia dónde mira el frente ni la ubicación', () => {
    const before = apply(emptySite, { location, frontBearingDeg: 200 })
    const after = readLot(apply(before, { frontageM: 10, depthM: 25 }))
    expect(after.frontBearingDeg).toBeCloseTo(200)
    expect(after.location).toEqual(location)
  })

  it('un lote irregular usa su primer lado como frente, gire como gire', () => {
    const clockwise = readLot(
      apply(emptySite, {
        polygon: [
          [0, 0],
          [10, 0],
          [14, 30],
          [0, 30],
        ],
        frontBearingDeg: 90,
      }),
    )
    const counter = readLot(
      apply(emptySite, {
        polygon: [
          [10, 0],
          [0, 0],
          [0, 30],
          [14, 30],
        ],
        frontBearingDeg: 90,
      }),
    )
    for (const lot of [clockwise, counter]) {
      expect(lot).toMatchObject({ rectangular: false, frontEdge: 0 })
      expect(lot.frontageM).toBeCloseTo(10)
      expect(lot.depthM).toBeCloseTo(30)
      expect(lot.frontBearingDeg).toBeCloseTo(90)
    }
  })

  it('el desnivel sube hacia el fondo y hacia la derecha vista desde la calle', () => {
    const site = apply(emptySite, { frontageM: 10, depthM: 20, slope: { toRearM: 2, toRightM: 1 } })
    const field = decodeTerrainField(site.terrain)
    if (!field) throw new Error('sin terreno')
    // El frente está en −z; desde la calle mirando hacia +z, la izquierda es +x.
    expect(heightAt(field, 5, -10)).toBeCloseTo(0, 1)
    expect(heightAt(field, 5, 10)).toBeCloseTo(2, 1)
    expect(heightAt(field, -5, -10)).toBeCloseTo(1, 1)
    expect(readLot(site).slope).toEqual({ toRearM: 2, toRightM: 1 })
    expect(apply(site, { slope: { toRearM: 0, toRightM: 0 } }).terrain).toBeUndefined()
  })

  it('rechaza cambios a medias', () => {
    expect(() => lotPatch(emptySite, { frontageM: 10 })).toThrow()
  })
})

function scene(site: SceneNodeLike, walls: SceneNodeLike[] = [], building: object = {}): SceneNodes {
  const nodes: SceneNodeLike[] = [
    site,
    { id: 'building_1', type: 'building', parentId: site.id, children: ['level_1'], ...building },
    {
      id: 'level_1',
      type: 'level',
      parentId: 'building_1',
      level: 0,
      height: 2.6,
      children: walls.map((w) => w.id),
    },
    ...walls,
  ]
  return Object.fromEntries(nodes.map((n) => [n.id, n]))
}

const wall = (start: [number, number], end: [number, number], height?: number): SceneNodeLike => ({
  id: 'wall_1',
  type: 'wall',
  parentId: 'level_1',
  start,
  end,
  ...(height ? { height } : {}),
})

describe('lo construido', () => {
  it('ubica los muros con la posición y el giro del edificio', () => {
    const nodes = scene(emptySite, [wall([0, 0], [2, 0], 3)], {
      position: [10, 0, 5],
      rotation: [0, Math.PI / 2, 0],
    })
    const [obstacle] = readBuilt(nodes).obstacles
    expect(obstacle?.a).toEqual([10, 5])
    expect(obstacle?.b[0]).toBeCloseTo(10)
    expect(obstacle?.b[1]).toBeCloseTo(3)
    expect(obstacle?.topM).toBeCloseTo(3)
  })
})

describe('sunReport', () => {
  const north = apply(emptySite, { location, frontageM: 12, depthM: 30, frontBearingDeg: 0 })

  it('sin ubicación o sin orientación no inventa nada', () => {
    expect(sunReport(scene(emptySite))).toBeNull()
    expect(sunReport(scene(apply(emptySite, { frontBearingDeg: 0 })))).toBeNull()
    expect(sunReport(scene(apply(emptySite, { location, frontageM: 12, depthM: 30 })))).toBeNull()
  })

  it('con el frente al norte, el frente es el lado de sol y el fondo el sombrío', () => {
    const report = sunReport(scene(north))
    expect(report?.facades.map((f) => f.cardinal)).toEqual(['Norte', 'Oeste', 'Sur', 'Este'])
    expect(report?.advice[0]).toContain('frente (norte)')
    expect(report?.advice[1]).toContain('fondo (sur)')
    expect(report?.seasons.winter.noonElevationDeg).toBeCloseTo(42.3, 0)
  })

  it('un muro alto deja con menos sol la zona que queda detrás', () => {
    const report = sunReport(scene(north, [wall([-6, -5], [6, -5], 6)]))
    const hours = (row: string) =>
      report?.zones.find((z) => z.row === row && z.column === 'Centro')?.hours?.winter
    expect(hours('Medio')).toBeLessThan((hours('Frente') ?? 0) - 1)
  })
})
