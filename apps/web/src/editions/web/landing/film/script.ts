import type { Point, Take, View } from '@tekton/pascal-host/showcase'
import { GARDEN } from '../house'
import { follow, type Track, type Window } from './track'

/**
 * El guion de la película de la portada. El tiempo se mide en pantallas recorridas al bajar la página: la 0 es la foto
 * del comienzo y en `END` la casa queda en manos de la persona. Un día entero, de una noche a la siguiente.
 */
export const END = 10.8

const TURN = 2 * Math.PI
const DAY = 1440

interface CameraKey extends View {
  at: number
  /** Cuánto más lejos hay que ir en una pantalla parada para que entre lo mismo de ancho. */
  tall?: number
  tallPitch?: number
}

const look = (at: number, pivot: Point, yaw: number, pitch: number, distance: number): CameraKey => ({
  at,
  pivot,
  yaw,
  pitch,
  distance,
})

const CAMERA: readonly CameraKey[] = [
  { at: 0, ...GARDEN },
  { at: 0.3, ...GARDEN },
  // Por arriba de la pileta y entre dos columnas de la galería, hasta la puerta.
  look(1.4, [-0.4, 1.55, -1], -0.02, 0.03, 6),
  look(2.1, [-0.45, 1.6, -3], 0.1, 0.01, 3),
  look(2.7, [-0.5, 1.6, -4.4], 0.2, 0, 1.3),
  // Adentro: gira despacio por el living mientras pasa el sol.
  look(3.15, [0.45, 1.6, -6.1], 1.75, 0.06, 0.3),
  look(4.2, [0.6, 1.6, -6.3], 2.1, 0.08, 0.3),
  // Mira para arriba cuando se levanta el techo, y sale por ahí.
  look(4.65, [0.6, 1.7, -6.2], 2.3, -0.42, 0.3),
  look(5.2, [0.5, 4.8, -5.8], 2.5, 0.42, 0.4),
  { ...look(5.8, [0, 0.8, -2.6], 2.95, 1.1, 16), tall: 1.45 },
  { ...look(6.35, [0, 0, -1], Math.PI, 1.5, 27), tall: 1.3 },
  { ...look(7.35, [0, 0, -1], Math.PI, 1.5, 25.5), tall: 1.3 },
  // Baja por la calle mientras la casa se vuelve a armar, y da la vuelta hasta el jardín.
  { ...look(8.45, [0, 1.2, -2.4], 4, 0.4, 21), tall: 1.8 },
  { ...look(9.55, [-0.4, 1.3, -0.4], 5.15, 0.15, 16), tall: 2, tallPitch: 0.24 },
  { at: END, ...GARDEN, yaw: GARDEN.yaw + TURN, tall: 2.3, tallPitch: 0.3 },
]

/** Cuánto manda el lente de la foto: solo al comienzo la casa va abajo, para dejarle lugar al título. */
const PHOTO: Track = [
  [0.3, 1],
  [1.4, 0],
]
const DOOR: Track = [
  [1.2, 0],
  [2, 1],
  [5.8, 1],
  [6.2, 0],
]
const ROOF: Track = [
  [4.3, 0],
  [5.4, 1],
  [7.95, 1],
  [8.65, 0],
]
const EMPTY: Track = [
  [5.95, 0],
  [6.65, 1],
  [7.25, 1],
  [8.35, 0],
]
/** El plano dibujado encima del terreno, y cuánto van trazadas sus líneas. */
const PLAN: Track = [
  [5.95, 0],
  [6.4, 1],
  [7.3, 1],
  [7.85, 0],
]
const INK: Track = [
  [6.05, 0],
  [6.95, 1],
]
/** Adentro, una pantalla parada mira por una ranura: el lente se abre. */
const INDOORS: Window = [2, 3.2, 4.3, 5.2]

/**
 * Afuera, la casa se corre para la derecha y le deja lugar al texto; en una pantalla parada, para arriba. Se mide en
 * partes de la distancia a la que se la mira, así se corre lo mismo de lejos que de cerca.
 */
const ASIDE: Track = [
  [5.2, 0],
  [6, 1],
  [9.8, 1],
  [END - 0.1, 0],
]
const ASIDE_RIGHT = 0.19
const ASIDE_UP = 0.1

function slide({ pivot: [x, y, z], yaw, pitch, distance }: View, right: number, up: number): View {
  const [sy, cy, sp, cp] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)]
  const [r, u] = [right * distance, up * distance]
  return { pivot: [x - r * cy + u * sy * sp, y - u * cp, z + r * sy + u * cy * sp], yaw, pitch, distance }
}

/** Hora solar, en minutos que siguen de largo a la medianoche. Arranca y termina con la luz de la foto. */
const clockOf = (dusk: number): Track => [
  [0, dusk],
  [0.3, dusk],
  [2.2, DAY + 40],
  [2.9, DAY + 290],
  [3.2, DAY + 325],
  [4, DAY + 480],
  [4.4, DAY + 630],
  [5.8, DAY + 720],
  [7.35, DAY + 800],
  [8.45, DAY + dusk - 170],
  [9.55, DAY + dusk - 42],
  [END - 0.2, DAY + dusk],
]

/** 0 en una pantalla apaisada y 1 en la de un celular parado. */
const tallness = (aspect: number) => Math.min(1, Math.max(0, (1 - aspect) / 0.54))

export interface Film {
  takeAt: (at: number) => Take
  /** Cuánto se ve el plano. */
  planAt: (at: number) => number
  /** Cuánto van trazadas sus líneas. */
  inkAt: (at: number) => number
}

/** Prepara la película para una pantalla con estas proporciones y para la luz que hay hoy a la hora de la foto. */
export function rollFilm(aspect: number, dusk: number): Film {
  const tall = tallness(aspect)
  const camera = (value: (key: CameraKey) => number) => follow(CAMERA.map((key) => [key.at, value(key)]))
  const [x, y, z] = [camera((k) => k.pivot[0]), camera((k) => k.pivot[1]), camera((k) => k.pivot[2])]
  const yaw = camera((k) => k.yaw)
  const pitch = camera((k) => k.pitch + ((k.tallPitch ?? k.pitch) - k.pitch) * tall)
  const distance = camera((k) => k.distance * (1 + ((k.tall ?? 1) - 1) * tall))
  const wide = follow([
    [INDOORS[0], 1],
    [INDOORS[1], 1 + 0.35 * tall],
    [INDOORS[2], 1 + 0.35 * tall],
    [INDOORS[3], 1],
  ])
  const aside = follow(ASIDE)
  const [photo, door, roof, empty] = [follow(PHOTO), follow(DOOR), follow(ROOF), follow(EMPTY)]
  const minutes = follow(clockOf(dusk))

  return {
    takeAt: (at) => ({
      view: slide(
        { pivot: [x(at), y(at), z(at)], yaw: yaw(at), pitch: pitch(at), distance: distance(at) },
        ASIDE_RIGHT * (1 - tall) * aside(at),
        ASIDE_UP * tall * aside(at),
      ),
      photo: photo(at),
      wide: wide(at),
      minutes: minutes(at),
      stage: { door: door(at), roof: roof(at), empty: empty(at) },
    }),
    planAt: follow(PLAN),
    inkAt: follow(INK),
  }
}

/** Las tomas que se dibujan escondidas mientras carga: entre todas pasan por cada ambiente, luz y pieza. */
export const REHEARSAL = [0, 1.6, 2.6, 3.5, 4.2, 4.8, 5.5, 6.3, 7.9, 8.5, 9.6, END] as const

export interface Scene {
  id: string
  shown: Window
  title: string
  text: string
}

export const SCENES: readonly Scene[] = [
  {
    id: 'entrar',
    shown: [0.95, 1.3, 2.1, 2.5],
    title: 'Entrá antes de que exista.',
    text: 'Abrí la puerta, cruzá la galería y parate en el living de una casa que todavía es una idea.',
  },
  {
    id: 'sol',
    shown: [2.85, 3.15, 4, 4.3],
    title: 'Mirá pasar el día entero.',
    text: 'Tekton calcula por dónde entra el sol, hora por hora, según hacia dónde mira tu lote.',
  },
  {
    id: 'techo',
    shown: [4.55, 4.8, 5.6, 5.9],
    title: 'Levantá el techo.',
    text: 'Todos los ambientes de un vistazo, con sus muebles y su lugar en el terreno.',
  },
  {
    id: 'plano',
    shown: [6.2, 6.5, 7.15, 7.4],
    title: 'Adentro de la casa hay un plano.',
    text: 'Cada pared con su medida, listo para que tu arquitecto lo abra y lo corrija.',
  },
  {
    id: 'armar',
    shown: [7.55, 7.85, 8.5, 8.8],
    title: 'Y del plano sale la casa.',
    text: 'Paredes, aberturas, muebles y techo: lo que dibujás se levanta en 3D.',
  },
  {
    id: 'noche',
    shown: [9.1, 9.4, 9.95, 10.25],
    title: 'Cae el sol y se prenden las luces.',
    text: 'La misma casa a cualquier hora, desde donde quieras mirarla.',
  },
]
