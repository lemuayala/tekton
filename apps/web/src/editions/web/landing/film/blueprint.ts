import type { Sheet } from '@tekton/pascal-host/showcase'

type Spot = readonly [x: number, z: number]
type Opening = readonly [kind: 'puerta' | 'corrediza' | 'ventana', center: number, width: number]

export interface PlanWall {
  from: Spot
  to: Spot
  openings: readonly Opening[]
}

/** La casa de muestra en planta, en metros. Es la misma de `casa-de-muestra.tekton.json`: lo controla una prueba. */
export const WALLS: readonly PlanWall[] = [
  {
    from: [-7, -8],
    to: [2, -8],
    openings: [
      ['puerta', 7.92, 1.1],
      ['ventana', 2.52, 2.6],
    ],
  },
  { from: [2, -8], to: [2, -2.5], openings: [['puerta', 3.85, 1]] },
  {
    from: [2, -2.5],
    to: [-7, -2.5],
    openings: [
      ['corrediza', 2.7, 4.2],
      ['ventana', 6.84, 3],
    ],
  },
  { from: [-7, -2.5], to: [-7, -8], openings: [['ventana', 2.2, 1.6]] },
  { from: [2, -8], to: [3.3, -8], openings: [] },
  { from: [3.3, -1], to: [2, -1], openings: [['puerta', 0.65, 0.9]] },
  { from: [2, -1], to: [2, -2.5], openings: [] },
  { from: [3.3, -8], to: [7, -8], openings: [] },
  { from: [7, -8], to: [7, -3.5], openings: [['ventana', 2.25, 1.8]] },
  { from: [3.3, -8], to: [3.3, -3.5], openings: [['puerta', 3.15, 0.85]] },
  { from: [3.3, -3.5], to: [3.3, -1], openings: [['puerta', 1.5, 0.8]] },
  { from: [7, -3.5], to: [3.3, -3.5], openings: [] },
  { from: [7, -3.5], to: [7, -1], openings: [['ventana', 1.25, 1]] },
  { from: [7, -1], to: [3.3, -1], openings: [] },
  { from: [7, -1], to: [7, 3.5], openings: [] },
  { from: [7, 3.5], to: [2, 3.5], openings: [['ventana', 2.5, 2.8]] },
  { from: [2, 3.5], to: [2, -1], openings: [['corrediza', 2.03, 2.4]] },
]

export const ROOMS: readonly { name: string; size?: string; at: Spot }[] = [
  { name: 'Living comedor', size: '9,00 × 5,50', at: [-2.5, -5.25] },
  { name: 'Dormitorio', size: '3,70 × 4,50', at: [5.15, -5.75] },
  { name: 'Baño', size: '3,70 × 2,50', at: [5.15, -2.25] },
  { name: 'Dorm. principal', size: '5,00 × 4,50', at: [4.5, 1.3] },
  { name: 'Galería', size: '9,00 × 3,10', at: [-2.5, -0.95] },
  { name: 'Pileta', at: [-2.6, 4.6] },
]
export const POOL = { from: [-6.3, 3], to: [1.1, 6.2] } as const
export const LOT = { from: [-9, -13], to: [9, 13] } as const
export const TREES: readonly Spot[] = [
  [-8, -6.5],
  [8, -10.8],
  [-7.6, -11.3],
  [8, 11.5],
  [7.9, 6.2],
  [-1.5, -11.6],
  [-8, -1.6],
]

/** Medidas afuera de la casa: de un punto a otro, y el texto. */
export const SIZES: readonly { from: Spot; to: Spot; text: string }[] = [
  { from: [-7, -9.1], to: [2, -9.1], text: '9,00' },
  { from: [2, -9.1], to: [7, -9.1], text: '5,00' },
  { from: [7.9, -8], to: [7.9, 3.5], text: '11,50' },
  { from: [-9, -13.8], to: [9, -13.8], text: 'Frente 18,00' },
]

const THICK = 0.2

/** La hoja tiene el norte arriba y el este a la derecha, como se dibuja un plano: al revés que los ejes de Pascal. */
export const PIXELS_PER_METER = 40
const REACH = 30
export const SHEET_PIXELS = REACH * 2 * PIXELS_PER_METER
export const SHEET: Sheet = {
  corner: [REACH, 0.06, REACH],
  across: [-1 / PIXELS_PER_METER, 0, 0],
  down: [0, 0, -1 / PIXELS_PER_METER],
}
export const onSheet = ([x, z]: Spot): Spot => [
  (REACH - x) * PIXELS_PER_METER,
  (REACH - z) * PIXELS_PER_METER,
]

/** Un punto de una pared: `along` metros desde donde empieza y `aside` hacia un costado. */
function spot({ from, to }: PlanWall, along: number, aside: number): Spot {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1])
  const [ux, uz] = [(to[0] - from[0]) / length, (to[1] - from[1]) / length]
  return onSheet([from[0] + ux * along - uz * aside, from[1] + uz * along + ux * aside])
}

const path = (points: readonly Spot[], close = false) =>
  `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}${close ? 'Z' : ''}`

export interface Stroke {
  kind: 'muro' | 'fina'
  d: string
}

/** Una pared como se dibuja en un plano: los tramos llenos, y en cada abertura, el vidrio o la hoja con su barrido. */
export function strokesOf(wall: PlanWall): Stroke[] {
  const length = Math.hypot(wall.to[0] - wall.from[0], wall.to[1] - wall.from[1])
  const half = THICK / 2
  const strokes: Stroke[] = []
  const solid = (from: number, to: number) => {
    if (to - from < 0.02) return
    const corners = [
      spot(wall, from, half),
      spot(wall, to, half),
      spot(wall, to, -half),
      spot(wall, from, -half),
    ]
    strokes.push({ kind: 'muro', d: path(corners, true) })
  }
  let done = -half
  for (const [kind, center, width] of [...wall.openings].sort((a, b) => a[1] - b[1])) {
    const [from, to] = [center - width / 2, center + width / 2]
    solid(done, from)
    done = to
    if (kind === 'puerta') {
      const radius = width * PIXELS_PER_METER
      const [open, shut] = [spot(wall, from, width), spot(wall, to, 0)]
      strokes.push({
        kind: 'fina',
        d: `${path([spot(wall, from, 0), open])}A${radius} ${radius} 0 0 1 ${shut[0].toFixed(1)} ${shut[1].toFixed(1)}`,
      })
      continue
    }
    // Una ventana son dos líneas en los bordes; una corrediza, dos hojas que se pisan en el medio.
    const [aside, overlap] = kind === 'ventana' ? [half, width / 2] : [half / 2, 0.1]
    strokes.push({ kind: 'fina', d: path([spot(wall, from, aside), spot(wall, center + overlap, aside)]) })
    strokes.push({ kind: 'fina', d: path([spot(wall, center - overlap, -aside), spot(wall, to, -aside)]) })
  }
  solid(done, length + half)
  return strokes
}
