import type { Photo } from '../content'
import builtSmall from '../images/toma-armada-900.webp'
import built from '../images/toma-armada-1600.webp'
import builtPhoneSmall from '../images/toma-armada-celular-480.webp'
import builtPhone from '../images/toma-armada-celular-760.webp'
import daySmall from '../images/toma-dia-900.webp'
import day from '../images/toma-dia-1600.webp'
import dayPhoneSmall from '../images/toma-dia-celular-480.webp'
import dayPhone from '../images/toma-dia-celular-760.webp'
import nightSmall from '../images/toma-noche-900.webp'
import night from '../images/toma-noche-1600.webp'
import nightPhoneSmall from '../images/toma-noche-celular-480.webp'
import nightPhone from '../images/toma-noche-celular-760.webp'
import doorSmall from '../images/toma-puerta-900.webp'
import door from '../images/toma-puerta-1600.webp'
import doorPhoneSmall from '../images/toma-puerta-celular-480.webp'
import doorPhone from '../images/toma-puerta-celular-760.webp'
import roofSmall from '../images/toma-techo-900.webp'
import roof from '../images/toma-techo-1600.webp'
import roofPhoneSmall from '../images/toma-techo-celular-480.webp'
import roofPhone from '../images/toma-techo-celular-760.webp'

/** Cuadros de la película ya dibujados: se ven mientras carga el 3D, o en su lugar donde no hay. */
export interface Still {
  /** El momento de la película en que se sacó. */
  at: number
  wide: Photo
  tall: Photo
}

export const STILLS: readonly Still[] = [
  { at: 2.2, wide: [doorSmall, door], tall: [doorPhoneSmall, doorPhone] },
  { at: 3.8, wide: [daySmall, day], tall: [dayPhoneSmall, dayPhone] },
  { at: 5.75, wide: [roofSmall, roof], tall: [roofPhoneSmall, roofPhone] },
  { at: 8.7, wide: [builtSmall, built], tall: [builtPhoneSmall, builtPhone] },
  { at: 10.1, wide: [nightSmall, night], tall: [nightPhoneSmall, nightPhone] },
]
