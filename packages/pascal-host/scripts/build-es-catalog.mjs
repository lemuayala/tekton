/**
 * Genera `src/i18n/es.generated.json` desde el catálogo .po que Pascal incluye en su paquete.
 *
 * Pascal compila solo las traducciones revisadas por una persona (72 de ~3.960 en la 1.1.6); el resto viaja en el
 * .po marcado "fuzzy". Las usamos igual, porque un editor mitad en inglés es peor que una traducción mejorable, y
 * las pasamos al vocabulario argentino con `src/i18n/es-ar.ts`. Correr de nuevo al actualizar Pascal: `pnpm i18n`.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { toRioplatense } from '../src/i18n/es-ar.ts'

const root = new URL('../', import.meta.url)
const po = readFileSync(
  new URL('node_modules/@pascal-app/editor/src/i18n/locales/es/messages.po', root),
  'utf8',
)

/** Une las líneas entre comillas de un campo del .po (msgid / msgstr). */
function field(block, name) {
  const match = block.match(new RegExp(`^${name} ((?:"(?:[^"\\\\]|\\\\.)*"\\s*)+)`, 'm'))
  return match ? [...match[1].matchAll(/"(?:[^"\\]|\\.)*"/g)].map((m) => JSON.parse(m[0])).join('') : ''
}

const messages = {}
for (const block of po.split(/\r?\n\r?\n/)) {
  const id = field(block, 'msgid')
  const text = field(block, 'msgstr')
  // Los textos "app.*" son de la app de Pascal, no del editor.
  if (id && text && !id.startsWith('app.')) messages[id] = toRioplatense(text)
}

const sorted = Object.fromEntries(Object.entries(messages).sort(([a], [b]) => (a < b ? -1 : 1)))
const out = new URL('src/i18n/es.generated.json', root)
writeFileSync(out, `${JSON.stringify(sorted, null, 2)}\n`)
console.log(`${Object.keys(sorted).length} textos → ${fileURLToPath(out)}`)
