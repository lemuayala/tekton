import { sunPosition } from '@tekton/domain'
import { HOURS, PLACE } from './house'

/** Altura del sol desde la que hay la luz de la foto: un rato después de que se escondió. */
const PHOTO_SUN_DEG = -7.5
const NOON = 720

/**
 * A qué hora de hoy hay la misma luz que en la foto. Pascal dibuja el sol de la fecha de hoy: a las 19:48, que es la hora
 * de la foto, en invierno ya es noche cerrada.
 */
export function photoHour(today: Date): number {
  const midnight =
    Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) - (PLACE.lng / 15) * 3_600_000
  let minutes = NOON
  while (
    minutes < HOURS.last &&
    sunPosition(new Date(midnight + minutes * 60_000), PLACE).elevationDeg > PHOTO_SUN_DEG
  ) {
    minutes += HOURS.step
  }
  return minutes
}
