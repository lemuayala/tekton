import { registerMessages } from '@pascal-app/core'
import { registerBundledLocales } from '@pascal-app/editor/locales'

export const EDITOR_LOCALE = 'es'

/**
 * Registra el español del editor: lo que Pascal trae compilado y encima nuestro catálogo completo con vocabulario
 * argentino (archivo grande, se baja aparte).
 *
 * Hay que esperarla ANTES de montar el editor: Pascal arma su traductor al renderizar y se suscribe a los cambios
 * después de montar, así que un catálogo que llega en el medio se pierde. Si falla, el editor abre igual.
 */
export async function registerSpanish(): Promise<void> {
  registerBundledLocales()
  try {
    const catalog = await import('./es.generated.json')
    await registerMessages(EDITOR_LOCALE, '', catalog.default)
  } catch (error) {
    console.error('[tekton] No se pudo cargar el español del editor', error)
  }
}
