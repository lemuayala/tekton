import { GeoPoint } from './lot'

const NUMBER = '(-?\\d{1,3}(?:\\.\\d+)?)'

/** Formatos en orden de confianza: el pin del lugar gana sobre el centro del mapa. */
const PATTERNS = [
  new RegExp(`!3d${NUMBER}!4d${NUMBER}`),
  new RegExp(`[?&](?:q|query|ll|destination)=(?:loc:)?${NUMBER},\\s*\\+?${NUMBER}`),
  new RegExp(`@${NUMBER},${NUMBER}`),
  new RegExp(`#map=\\d+/${NUMBER}/${NUMBER}`),
  new RegExp(`^\\s*${NUMBER}\\s*[,;\\s]\\s*${NUMBER}\\s*$`),
]

/**
 * Lee una ubicación pegada: "-34.60, -58.38", o el enlace largo de Google Maps u OpenStreetMap.
 * Los enlaces cortos (maps.app.goo.gl) no traen las coordenadas adentro: devuelve null.
 */
export function parseLocation(text: string): GeoPoint | null {
  let source = text.trim()
  try {
    source = decodeURIComponent(source)
  } catch {
    // Un "%" suelto: se usa el texto como vino.
  }
  for (const pattern of PATTERNS) {
    const match = pattern.exec(source)
    if (!match) continue
    const parsed = GeoPoint.safeParse({ lat: Number(match[1]), lng: Number(match[2]) })
    if (parsed.success) return parsed.data
  }
  return null
}
