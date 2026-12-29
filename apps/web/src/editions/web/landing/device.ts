/** Dibuja el procesador, sin placa de video: la casa se vería a los saltos. */
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render/i

/** El nombre de lo que dibuja, o null si el navegador no puede mostrar 3D. */
function renderer(): string | null {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    if (!gl) return null
    const debug = gl.getExtension('WEBGL_debug_renderer_info')
    const name = String(gl.getParameter(debug ? debug.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return name
  } catch {
    return null
  }
}

export const canShow3d = (): boolean => renderer() !== null

/**
 * El 3D baja varios megas y usa la placa de video: llega solo, por atrás, donde hay placa y una conexión sin apuro. Con
 * ahorro de datos, red lenta, poca memoria o pedido de menos movimiento quedan las fotos y un botón.
 */
export function loadsAlone(): boolean {
  const { connection, deviceMemory } = navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string }
    deviceMemory?: number
  }
  return (
    window.matchMedia('(prefers-reduced-motion: no-preference)').matches &&
    !connection?.saveData &&
    (connection?.effectiveType ?? '4g') === '4g' &&
    (deviceMemory ?? 4) >= 4 &&
    !SOFTWARE.test(renderer() ?? 'software')
  )
}

/** Espera a que el navegador quede libre. Safari y todo iPhone no tienen `requestIdleCallback`: ahí es una espera corta. */
export function whenIdle(run: () => void): () => void {
  if (typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(run, { timeout: 3000 })
    return () => window.cancelIdleCallback(id)
  }
  const id = window.setTimeout(run, 1200)
  return () => window.clearTimeout(id)
}

/** El número cambia cuando cambia la forma de dibujar: una caída de antes ya no dice nada. */
const RUNNING = 'tekton-portada-3d-2'
/** Pasado este tiempo se vuelve a probar: pudo ser algo del momento. */
const TRUCE_MS = 24 * 60 * 60 * 1000

/**
 * Si el teléfono se queda sin memoria, cierra la página sin avisar. Mientras el 3D está a la vista queda anotado, y si la
 * página vuelve a abrirse con la nota puesta es que se cayó: esa vez no carga solo.
 */
export function crashedBefore(): boolean {
  try {
    return Date.now() - Number(localStorage.getItem(RUNNING) ?? 0) < TRUCE_MS
  } catch {
    return false
  }
}

/** Anota que el 3D está a la vista hasta que se oculte la página, se la deje o se llame a lo que devuelve. */
export function noteRunning(): () => void {
  const write = () => {
    try {
      if (document.visibilityState === 'visible') localStorage.setItem(RUNNING, String(Date.now()))
      else localStorage.removeItem(RUNNING)
    } catch {
      // Sin almacenamiento no hay nota: la página anda igual.
    }
  }
  const erase = () => {
    try {
      localStorage.removeItem(RUNNING)
    } catch {
      // Igual que arriba.
    }
  }
  write()
  document.addEventListener('visibilitychange', write)
  window.addEventListener('pagehide', erase)
  return () => {
    document.removeEventListener('visibilitychange', write)
    window.removeEventListener('pagehide', erase)
    erase()
  }
}
