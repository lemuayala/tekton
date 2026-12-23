/** Modelos, texturas y sonidos del catálogo de Pascal: es lo único de afuera que carga la app. */
const PASCAL = 'https://editor.pascal.app https://cdn.pascal.app https://byrpxoiotywskoojsrzd.supabase.co'
/** Dibujos de las ayudas del mouse, que Pascal pide por nombre. */
const ICONS = 'https://api.iconify.design'
/** Decodificadores de modelos y texturas, con la versión exacta de `three`: al actualizarlo, cambiarla acá. */
const DECODERS = 'https://www.gstatic.com/draco/ https://cdn.jsdelivr.net/npm/three@0.187.0/'

/**
 * Next necesita scripts en línea para arrancar. `unsafe-eval` queda afuera a propósito: una copia ajena puede traer
 * piezas con código y así no corren.
 */
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:",
  "worker-src 'self' blob:",
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${PASCAL}`,
  `media-src 'self' ${PASCAL}`,
  "font-src 'self' data:",
  `connect-src 'self' data: blob: ${PASCAL} ${ICONS} ${DECODERS}`,
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ')

export const securityHeaders = [
  { key: 'Content-Security-Policy', value: CONTENT_SECURITY_POLICY },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'same-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
]
