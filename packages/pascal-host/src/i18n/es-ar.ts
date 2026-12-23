/**
 * Pasa los textos de Pascal (español de España) al vocabulario de obra argentino.
 *
 * El orden importa: "techo" → "cielorraso" va antes que "cubierta" → "techo". Cuando cambia el género de la palabra
 * también cambian el artículo y el adjetivo que la acompañan.
 */

interface NounRule {
  from: string
  to: string
  /** La palabra original es femenina y la nueva masculina: hay que ajustar artículos y adjetivos. */
  toMasculine?: boolean
}

const NOUNS: readonly NounRule[] = [
  { from: 'techo', to: 'cielorraso' },
  { from: 'tejado', to: 'techo' },
  { from: 'cubierta', to: 'techo', toMasculine: true },
  { from: 'suelo', to: 'piso' },
  { from: 'estancia', to: 'ambiente', toMasculine: true },
  { from: 'valla', to: 'cerco', toMasculine: true },
]

/** Imperativos de "tú" que en la interfaz siempre son una orden (salvo después de "se"). */
const VOSEO: Readonly<Record<string, string>> = {
  haz: 'hacé',
  elige: 'elegí',
  pulsa: 'presioná',
  arrastra: 'arrastrá',
  vuelve: 'volvé',
  selecciona: 'seleccioná',
  mantén: 'mantené',
}

const ARTICLES: Readonly<Record<string, string>> = {
  'de la': 'del',
  'a la': 'al',
  la: 'el',
  las: 'los',
  una: 'un',
  unas: 'unos',
  esta: 'este',
  estas: 'estos',
  otra: 'otro',
  ninguna: 'ningún',
  nueva: 'nuevo',
}

const LETTER = '\\p{L}'

function matchCase(source: string, target: string): string {
  const first = source.charAt(0)
  return first !== first.toLowerCase() ? target.charAt(0).toUpperCase() + target.slice(1) : target
}

function applyNoun(text: string, { from, to, toMasculine }: NounRule): string {
  if (!toMasculine) {
    return text.replace(
      new RegExp(`(?<!${LETTER})(${from})(s)?(?!${LETTER})`, 'giu'),
      (_, noun: string, pl?: string) => matchCase(noun, to) + (pl ? 's' : ''),
    )
  }
  const articles = Object.keys(ARTICLES).join('|')
  const pattern = new RegExp(
    `(?<!${LETTER})(?:(${articles}) )?(${from})(s)?(?: (${LETTER}+?)(as?))?(?!${LETTER})`,
    'giu',
  )
  return text.replace(pattern, (_, article?: string, noun = '', pl = '', stem?: string, ending = '') => {
    const head = article ? `${matchCase(article, ARTICLES[article.toLowerCase()] ?? article)} ` : ''
    // Solo concuerdan los adjetivos conocidos: "valla curva" sí, "cubierta para" no.
    const isAdjective =
      stem !== undefined && /^(curv|rect|plan|inclinad|cerrad|abiert|nuev|seleccionad|contigu)$/i.test(stem)
    const tail = stem === undefined ? '' : ` ${stem}${isAdjective ? ending.replace(/a/i, 'o') : ending}`
    return `${head}${matchCase(noun, to)}${pl}${tail}`
  })
}

function applyVoseo(text: string): string {
  const words = Object.keys(VOSEO).join('|')
  return text.replace(new RegExp(`(?<!${LETTER})(?<!se )(${words})(?!${LETTER})`, 'giu'), (word: string) =>
    matchCase(word, VOSEO[word.toLowerCase()] ?? word),
  )
}

export function toRioplatense(text: string): string {
  return applyVoseo(NOUNS.reduce(applyNoun, text))
}
