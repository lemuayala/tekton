/**
 * La cámara de la casa en vivo: cuentas puras, sin Three.js, para poder probarlas.
 *
 * Ejes de Pascal: x al este del plano, y hacia arriba, z hacia el fondo. Ángulos en radianes.
 */

export type Point = readonly [x: number, y: number, z: number]

export interface View {
  /** El punto alrededor del cual se gira. */
  pivot: Point
  /** Desde qué lado se mira: 0 es desde z positivo, y crece hacia x positivo. */
  yaw: number
  /** Altura de la cámara sobre el punto de giro. */
  pitch: number
  distance: number
  /** Parado adentro: arrastrar mueve la mirada, no la casa. */
  inside?: boolean
  /** Sin el techo, para ver los ambientes desde arriba. */
  roofless?: boolean
}

/** La planta de la casa: la cámara nunca atraviesa sus paredes. */
export interface Footprint {
  x: readonly [min: number, max: number]
  z: readonly [min: number, max: number]
  height: number
}

/** Una foto tomada con la misma cámara: con esto el 3D arranca calzado sobre ella. */
export interface PhotoLens {
  width: number
  height: number
  /** Distancia focal, en píxeles de la foto. */
  focal: number
  /** Cuánto por debajo del centro de la foto pasa el eje de la cámara, en píxeles. */
  axisBelowCenter: number
  /** Cuánto mira por encima del punto de giro: deja la casa abajo y el cielo arriba. */
  tilt: number
}

/** Lo que tapan los mandos, en píxeles: la casa queda en el medio de lo que se ve. */
export interface Cover {
  top: number
  bottom: number
}

export interface Lens {
  fov: number
  /** Cuánto mira por encima del punto de giro. */
  tilt: number
}

const MARGIN = 1.2
const MAX_DISTANCE = 44
const LOWEST = 0.04
const HIGHEST = 1.45
const INSIDE_PITCH = 0.55

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/**
 * El lente que calza el 3D sobre una foto puesta con `object-fit: cover; object-position: bottom`. Con `cover`, la casa
 * deja el lugar que tenía en la foto y va al medio de lo que queda a la vista.
 */
export function lensOf(photo: PhotoLens, width: number, height: number, cover?: Cover | null): Lens {
  const scale = Math.max(width / photo.width, height / photo.height)
  const focal = photo.focal * scale
  const axis = height - (photo.height / 2 - photo.axisBelowCenter) * scale
  return {
    fov: (2 * Math.atan(height / 2 / focal) * 180) / Math.PI,
    tilt: cover
      ? Math.atan((cover.top - cover.bottom) / 2 / focal)
      : photo.tilt + Math.atan((axis - height / 2) / focal),
  }
}

/** De este lado, cuánto hay desde el punto de giro hasta salir de la casa. */
function toOutside({ pivot: [x, , z], yaw }: View, house: Footprint): number {
  const toWall = (from: number, step: number, [min, max]: readonly [number, number]) =>
    Math.abs(step) < 1e-6 ? Number.POSITIVE_INFINITY : ((step > 0 ? max : min) - from) / step
  return Math.max(0, Math.min(toWall(x, Math.sin(yaw), house.x), toWall(z, Math.cos(yaw), house.z)))
}

/** Hasta dónde se puede acercar mirando desde ese lado: contra la pared, o por encima del techo. */
export function closest(view: View, house: Footprint): number {
  const besideWall = (toOutside(view, house) + MARGIN) / Math.max(0.05, Math.cos(view.pitch))
  const aboveRoof = (house.height + MARGIN - view.pivot[1]) / Math.max(0.05, Math.sin(view.pitch))
  return Math.min(besideWall, aboveRoof)
}

/** La vista más parecida a la pedida que no atraviesa el piso ni la casa. */
export function settle(view: View, house: Footprint): View {
  if (view.inside) return { ...view, pitch: clamp(view.pitch, -INSIDE_PITCH, INSIDE_PITCH) }
  const pitch = clamp(view.pitch, LOWEST, HIGHEST)
  const at = { ...view, pitch }
  return { ...at, distance: clamp(view.distance, Math.min(closest(at, house), MAX_DISTANCE), MAX_DISTANCE) }
}

/**
 * Gira la mirada. `dx` y `dy` son una fracción de vuelta: positivo lleva la casa a la derecha y hacia abajo. Afuera, la
 * cámara sigue a la misma distancia de la pared que tiene enfrente: si no, del lado largo quedaría encima del techo.
 */
export function turn(view: View, dx: number, dy: number, house: Footprint): View {
  const way = view.inside ? 1 : -1
  const full = 2 * Math.PI
  const turned = { ...view, yaw: view.yaw + way * dx * full, pitch: view.pitch - way * dy * full }
  if (view.inside) return turned
  return { ...turned, distance: view.distance + toOutside(turned, house) - toOutside(view, house) }
}

export const zoom = (view: View, factor: number): View =>
  view.inside ? view : { ...view, distance: view.distance * factor }

/** En pantallas angostas, de más lejos y de más arriba: si no, la casa no entra de ancho y sobra piso vacío. */
export const fitWidth = (view: View, aspect: number): View =>
  view.inside || aspect >= 1
    ? view
    : {
        ...view,
        pitch: Math.max(view.pitch, 0.3),
        distance: view.distance * Math.min(2.3, 1.05 / aspect),
      }

/** El mismo giro, dado por el camino corto desde donde está la cámara. */
export function nearestYaw(from: number, to: number): number {
  const full = 2 * Math.PI
  return to + Math.round((from - to) / full) * full
}

export function cameraPosition({ pivot: [x, y, z], yaw, pitch, distance }: View): Point {
  const flat = distance * Math.cos(pitch)
  return [x + flat * Math.sin(yaw), y + distance * Math.sin(pitch), z + flat * Math.cos(yaw)]
}

/** Un cuadro de la película: dónde está la cámara, qué hora es y qué partes de la casa están puestas. */
export interface Take {
  view: View
  /** 1 mira como la foto, con la casa abajo y el cielo arriba; 0 mira derecho. */
  photo: number
  /** Más de 1 abre el lente: adentro de un ambiente, en una pantalla angosta. */
  wide: number
  minutes: number
  stage: Stage
}

/** De 0 (la casa como está dibujada) a 1. */
export interface Stage {
  /** Las hojas de la puerta de la galería, abiertas. */
  door: number
  /** El techo, levantado hasta perderse de vista. */
  roof: number
  /** Sin muebles ni paredes: queda el terreno. */
  empty: number
}

export const widen = (fov: number, wide: number): number =>
  (Math.atan(Math.tan((fov * Math.PI) / 360) * wide) * 360) / Math.PI

/** Un rectángulo apoyado en el terreno, en píxeles: dónde cae su esquina y hacia dónde van su ancho y su alto. */
export interface Sheet {
  corner: Point
  across: Point
  down: Point
}

/**
 * La transformación CSS que acuesta una hoja sobre el terreno, vista por la misma cámara que dibuja la casa. Con esto el
 * plano, que es una página común, calza sobre el 3D.
 */
export function layDown(sheet: Sheet, view: View, lens: Lens, width: number, height: number): string {
  const eye = cameraPosition(view)
  const pitch = lens.tilt - view.pitch
  const [sy, cy, sp, cp] = [Math.sin(view.yaw), Math.cos(view.yaw), Math.sin(pitch), Math.cos(pitch)]
  const right: Point = [cy, 0, -sy]
  const up: Point = [sy * sp, cp, cy * sp]
  const back: Point = [sy * cp, -sp, cy * cp]
  const focal = height / 2 / Math.tan((lens.fov * Math.PI) / 360)
  const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  // Cada columna: un vector del mundo llevado a píxeles, con la profundidad como cuarta coordenada.
  const column = (v: Point) => {
    const depth = -dot(back, v)
    return [(width / 2) * depth + focal * dot(right, v), (height / 2) * depth - focal * dot(up, v), 0, depth]
  }
  const { corner, across, down } = sheet
  const from: Point = [corner[0] - eye[0], corner[1] - eye[1], corner[2] - eye[2]]
  // Dividir todo por lo mismo no cambia dónde cae cada punto, y Safari solo dibuja bien si el último número es 1.
  const origin = column(from)
  const last = Math.abs(origin[3] ?? 1) || 1
  const numbers = [...column(across), ...column(down), 0, 0, last, 0, ...origin].map((n) => n / last)
  return `matrix3d(${numbers.map((n) => n.toFixed(9)).join(',')})`
}
