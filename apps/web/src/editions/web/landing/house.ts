import type { Cover, Footprint, PhotoLens, View } from '@tekton/pascal-host/showcase'

/** Todo lo que la portada sabe de la casa de muestra (docs/portada.md): una casa y un lote inventados, en Córdoba. */
export const PLACE = { lat: -31.42, lng: -64.19 }
export const FRONT_BEARING = 180

export const HOUSE: Footprint = { x: [-7.1, 7.1], z: [-8.1, 3.6], height: 3.4 }

/** La cámara de la foto del comienzo, sacada de la foto misma: el 3D aparece calzado sobre ella. */
export const GARDEN: View = {
  pivot: [-0.68, 1.3, 1],
  yaw: -0.425,
  pitch: 0.049,
  distance: 12.75,
}

export const HERO_LENS: PhotoLens = {
  width: 2880,
  height: 1769,
  focal: 1925,
  axisBelowCenter: 0,
  tilt: 0.167,
}
export const HERO_PHONE_LENS: PhotoLens = {
  width: 1600,
  height: 2658,
  focal: 2215,
  axisBelowCenter: 113,
  tilt: 0.167,
}

export const VIEWS: readonly { name: string; view: View }[] = [
  { name: 'Jardín', view: GARDEN },
  { name: 'Calle', view: { pivot: [0, 1.4, -5], yaw: 2.78, pitch: 0.12, distance: 19 } },
  {
    name: 'Arriba',
    view: { pivot: [0, 0, -2], yaw: -0.5, pitch: 0.92, distance: 27, roofless: true },
  },
  {
    name: 'Adentro',
    view: { pivot: [0.9, 1.6, -6.4], yaw: 2.3, pitch: 0.05, distance: 0.3, inside: true },
  },
]

/** La barra de arriba, y el título con los mandos de abajo, mientras se recorre la casa. */
export const COVER: Cover = { top: 68, bottom: 210 }
export const COVER_PHONE: Cover = { top: 68, bottom: 300 }

/** Hora solar, en minutos. */
export const HOURS = { first: 300, last: 1296, step: 12 }
