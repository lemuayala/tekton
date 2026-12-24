import { sceneRegistry, useScene } from '@pascal-app/core'
import { heldReasons, poseDoorMovingParts } from '@pascal-app/viewer'
import type { Stage } from './camera'

/** Lo que se usa de los objetos de Three.js. */
interface Body {
  name: string
  visible: boolean
  children: Body[]
  position: { x: number; y: number }
  matrixAutoUpdate: boolean
  matrix: { elements: number[] }
  updateMatrix: () => void
}

interface Piece {
  id: string
  /** Su turno, de 0 a 1: la casa se arma de una punta a la otra. */
  turn: number
}

interface Cast {
  roof: string | undefined
  ground: string | undefined
  ceilings: string[]
  walls: { id: string; openings: readonly string[] }[]
  furniture: Piece[]
  doors: string[]
}

/** Hasta dónde sube el techo, en metros: queda atrás de la cámara. */
const ROOF_LIFT = 34
/** Desde qué altura caen los muebles. */
const DROP = 3.2
/** Qué parte del tiempo tarda cada pieza; el resto es la espera de su turno. */
const PIECE_TIME = 0.4
/** Los muebles se van antes de que bajen las paredes. */
const FURNITURE_TIME = 0.7
const WALLS_FROM = 0.45
const GONE = 0.001

const clamp = (value: number) => Math.min(1, Math.max(0, value))
const smooth = (value: number) => value * value * (3 - 2 * value)

const bodyOf = (id: string) => sceneRegistry.nodes.get(id) as unknown as Body | undefined

function readCast(): Cast {
  const nodes = Object.values(useScene.getState().nodes)
  const levels = nodes.filter((node) => node.type === 'level').sort((a, b) => a.level - b.level)
  const pieces = nodes.flatMap((node) => {
    const indoors = node.type === 'item' && node.asset.category !== 'outdoor'
    return indoors || node.type === 'beam' || node.type === 'column' ? [node] : []
  })
  const places = pieces.map(({ id }) => ({ id, x: bodyOf(id)?.position.x ?? 0 })).sort((a, b) => a.x - b.x)
  const ids = (type: string) => nodes.filter((node) => node.type === type).map(({ id }) => id)
  return {
    ground: levels[0]?.id,
    roof: levels.length > 1 ? levels.at(-1)?.id : undefined,
    ceilings: ids('ceiling'),
    walls: nodes.flatMap((node) => (node.type === 'wall' ? [{ id: node.id, openings: node.children }] : [])),
    furniture: places.map(({ id }, i) => ({ id, turn: i / Math.max(1, places.length - 1) })),
    doors: nodes.flatMap((node) =>
      node.type === 'door' && node.doorType === 'sliding' && node.leafCount === 4 ? [node.id] : [],
    ),
  }
}

/** Dibuja la pieza más arriba o más chica sin tocar su lugar, que es de Pascal. */
function pose(body: Body | undefined, lift: number, size: number, height = size): void {
  if (!body) return
  if (lift === 0 && size === 1 && height === 1) {
    if (body.matrixAutoUpdate) return
    body.matrixAutoUpdate = true
    body.updateMatrix()
    return
  }
  body.matrixAutoUpdate = false
  body.updateMatrix()
  const m = body.matrix.elements
  for (const [column, by] of [size, height, size].entries()) {
    for (let row = 0; row < 3; row++) m[column * 4 + row] = (m[column * 4 + row] ?? 0) * by
  }
  m[13] = (m[13] ?? 0) + lift
}

/** Achica una abertura hacia el piso, junto con su pared. */
function sink(body: Body | undefined, height: number): void {
  if (!body) return
  pose(body, 0, 1)
  if (height === 1) return
  body.matrixAutoUpdate = false
  body.updateMatrix()
  const m = body.matrix.elements
  for (const i of [1, 5, 9, 13]) m[i] = (m[i] ?? 0) * height
}

/**
 * Pascal junta en una malla las paredes que comparten materiales y guarda cómo estaban en ese momento: a esas no se las
 * toca. Se achican la malla entera y, aparte, sus aberturas, que se dibujan solas.
 */
function sinkWalls({ ground, walls }: Cast, height: number): void {
  for (const child of (ground ? bodyOf(ground)?.children : undefined) ?? []) {
    if (child.name === 'wall-batch') child.matrix.elements[5] = height
  }
  for (const { id, openings } of walls) {
    const wall = sceneRegistry.nodes.get(id)
    const merged = wall && heldReasons(wall)?.has('wall-batched')
    pose(bodyOf(id), 0, 1, merged ? 1 : height)
    for (const opening of openings) sink(bodyOf(opening), merged ? height : 1)
  }
}

/**
 * Pone la casa como la pide la película: abre la puerta, levanta el techo, saca los muebles y baja las paredes. No cambia
 * la escena, solo cómo se dibuja, y con todo en 0 queda como la dibujó Pascal.
 */
export function createStage(): (stage: Stage) => void {
  let cast: Cast | undefined
  let revision = -1
  let roofRest: number | undefined
  let wasEmpty = 0
  let wasOpen = -1

  return ({ door, roof, empty }) => {
    const mounted = sceneRegistry.revision
    if (!cast || revision !== mounted) {
      cast = readCast()
      revision = mounted
      wasOpen = -1
    }

    // Pascal lleva cada nivel a su altura en todos los cuadros, después de dibujar: hay que levantarlo cada vez.
    const top = cast.roof ? bodyOf(cast.roof) : undefined
    const lift = ROOF_LIFT * roof * roof
    if (top) {
      if (roof === 0) roofRest = top.position.y
      else if (roofRest !== undefined) top.position.y = roofRest + lift
      top.visible = roof < 1
    }
    for (const id of cast.ceilings) {
      const body = bodyOf(id)
      pose(body, lift, 1)
      if (body) body.visible = roof < 1
    }

    if (empty > 0 || wasEmpty > 0) {
      wasEmpty = empty
      const height = Math.max(GONE, 1 - smooth(clamp((empty - WALLS_FROM) / (1 - WALLS_FROM))))
      sinkWalls(cast, height)
      const packing = empty / FURNITURE_TIME
      for (const { id, turn } of cast.furniture) {
        const away = smooth(clamp((packing - turn * (1 - PIECE_TIME)) / PIECE_TIME))
        pose(bodyOf(id), DROP * away, Math.max(GONE, 1 - away * away))
      }
    }

    if (door !== wasOpen) {
      wasOpen = door
      const { nodes } = useScene.getState()
      for (const id of cast.doors) {
        const body = sceneRegistry.nodes.get(id)
        if (body) poseDoorMovingParts(nodes[id as keyof typeof nodes] as never, body as never, door)
      }
    }
  }
}
