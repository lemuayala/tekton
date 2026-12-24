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
 * El 3D baja varios megas y usa la placa de video: arranca solo en computadoras con placa, sin ahorro de datos y sin
 * pedido de menos movimiento. En el resto queda la foto y un botón.
 */
export function startsAlone(): boolean {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } }
  return (
    window.matchMedia('(min-width: 1024px) and (pointer: fine) and (prefers-reduced-motion: no-preference)')
      .matches &&
    !connection?.saveData &&
    !SOFTWARE.test(renderer() ?? 'software')
  )
}
