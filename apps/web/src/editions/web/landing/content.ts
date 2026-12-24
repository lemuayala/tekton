import type { StaticImageData } from 'next/image'
import arquitecto from './images/arquitecto.webp'
import arquitectoSmall from './images/arquitecto-1200.webp'
import disenar from './images/disenar.webp'
import disenarSmall from './images/disenar-1200.webp'
import interior from './images/interior.webp'
import interiorSmall from './images/interior-1200.webp'
import lote from './images/lote.webp'
import loteSmall from './images/lote-1200.webp'
import sol from './images/sol.webp'
import solSmall from './images/sol-1200.webp'

export const REPOSITORY = 'https://github.com/lemuayala/tekton'

/** La misma foto, de menor a mayor ancho: el navegador baja la que necesita. */
export type Photo = readonly [small: StaticImageData, large: StaticImageData]

export const srcSet = (photo: Photo) => photo.map(({ src, width }) => `${src} ${width}w`).join(', ')

/** El ancho de todas las secciones. */
export const WIDTH = 'mx-auto w-full max-w-7xl px-5 md:px-8'

export interface Shot {
  photo: Photo
  alt: string
}

interface Step extends Shot {
  title: string
  text: string
  points: readonly string[]
}

/** Capturas reales de la app con una casa inventada (docs/portada.md dice cómo rehacerlas). */
export const APP_SHOT: Shot = {
  photo: [disenarSmall, disenar],
  alt: 'Tekton con una casa de una planta al atardecer: galería con pérgola, pileta y el panel para construir',
}

export const STATEMENT =
  'Lo que acabás de recorrer se diseñó con Tekton, desde el navegador, sin instalar nada. Ahora te toca con tu lote.'

export const STEPS: readonly Step[] = [
  {
    title: 'Empezá por tu terreno',
    text: 'Cargá las medidas, la ubicación y hacia dónde mira el frente. Si ya hay algo construido, dibujalo primero.',
    points: ['Orientación del frente', 'Retiros del municipio', 'Desnivel del terreno'],
    photo: [loteSmall, lote],
    alt: 'Panel Mi lote con las medidas del terreno y la casa vista desde arriba',
  },
  {
    title: 'Recorré la casa por dentro',
    text: 'Levantá paredes, abrí ventanas, elegí materiales y ubicá los muebles. Todo se ve en 3D mientras lo hacés.',
    points: ['Muros, techos y escaleras', 'Muebles y plantas para ubicar', 'Materiales para pintar'],
    photo: [interiorSmall, interior],
    alt: 'Living de la casa por dentro, con sillón, mesa ratona, planta y la luz de la tarde en la pared',
  },
  {
    title: 'Mirá por dónde entra el sol',
    text: 'Tekton calcula cuántas horas de sol recibe cada lado en invierno y en verano, y te dice qué conviene poner ahí.',
    points: ['Horas de sol por fachada', 'Sombras a cualquier hora', 'Consejos según la orientación'],
    photo: [solSmall, sol],
    alt: 'Panel Sol con las horas de sol de cada lado de la casa y las sombras sobre el terreno',
  },
  {
    title: 'Llevásela a tu arquitecto',
    text: 'Descargá el plano y la maqueta. Tu arquitecto la abre en su programa y la corrige, en vez de empezar de cero.',
    points: ['Plano en PDF', 'Modelo IFC editable', 'Maqueta 3D para ver en el celular'],
    photo: [arquitectoSmall, arquitecto],
    alt: 'Plano de la casa en dos dimensiones y la lista de archivos para descargar',
  },
]

export const QUESTIONS = [
  {
    question: '¿Cuánto cuesta?',
    answer: 'Nada. Es un proyecto personal, sin fines de lucro y de código abierto.',
  },
  {
    question: '¿Quién ve mi casa?',
    answer:
      'Nadie más que vos. No hay cuentas: cada casa se guarda en tu navegador. Si querés abrirla en otra computadora, descargás una copia.',
  },
  {
    question: '¿Reemplaza a un arquitecto?',
    answer:
      'No. Te ayuda a ordenar tus ideas y a explicarlas. Los cálculos, los permisos y la obra necesitan un profesional.',
  },
  {
    question: '¿Y la inteligencia artificial?',
    answer:
      'Está en la versión que instalás en tu computadora: le pedís cambios a Claude y los dibuja en tu casa. Usa tu propia clave, por eso no está en esta página.',
  },
] as const
