import { type NextRequest, NextResponse } from 'next/server'
import { onlyLocal } from './server/only-local'

/** Las páginas también muestran datos de las casas. Las rutas de `/api` se cuidan solas, con el mismo control. */
export function proxy(request: NextRequest) {
  return onlyLocal(request) ?? NextResponse.next()
}

export const config = { matcher: ['/', '/proyecto/:path*', '/scene/:path*'] }
