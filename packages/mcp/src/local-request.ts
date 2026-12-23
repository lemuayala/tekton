const LOOPBACK = new Set(['localhost', '127.0.0.1', '[::1]'])

function hostnameOf(value: string): string | null {
  try {
    return new URL(value.includes('://') ? value : `http://${value}`).hostname
  } catch {
    return null
  }
}

/**
 * Solo se atiende a programas de esta computadora. Mirar Host y Origin frena que una página web cualquiera, abierta en
 * el navegador, le hable al servidor local (DNS rebinding).
 */
export function isLocalRequest(request: Request): boolean {
  const host = hostnameOf(request.headers.get('host') ?? request.url)
  const origin = request.headers.get('origin')
  if (!host || !LOOPBACK.has(host)) return false
  return origin === null || LOOPBACK.has(hostnameOf(origin) ?? '')
}
