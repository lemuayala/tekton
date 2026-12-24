import { builtinPlugin } from '@pascal-app/nodes'
import { configureViewer } from '@pascal-app/viewer'
import { registerSpanish } from './i18n/register'
import { registerNodes } from './nodes'

let booting: Promise<void> | undefined

/**
 * Arranque de Pascal en el navegador, una sola vez por página. Hay que esperarlo antes de montar el editor:
 * si el registro de nodos está vacío, cada nodo se dibuja como `null` (ver `apps/editor/lib/bootstrap.ts` de Pascal).
 *
 * Nuestros plugins (sol, fases, aprender) se van a sumar acá con `extendPluginDiscovery`.
 */
export function bootstrapPascal(): Promise<void> {
  booting ??= boot()
  return booting
}

async function boot(): Promise<void> {
  // Los íconos de Pascal no tienen licencia para redistribuir: la app sirve los suyos con los mismos nombres.
  // Los modelos y texturas se bajan del CDN público de Pascal, que es lo que `configureViewer` hace por defecto.
  configureViewer({ iconsBaseUrl: '/icons' })
  registerNodes('edit', builtinPlugin.nodes)
  await registerSpanish()
}
