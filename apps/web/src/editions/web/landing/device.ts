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
