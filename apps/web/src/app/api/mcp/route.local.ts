import { mcpHandler } from '@/server/mcp'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** Puerta de entrada para la IA (MCP por HTTP). Ver docs/conectar-ia.md. */
const handle = (request: Request) => {
  // Pascal arma el enlace al editor con esta variable; sale de la dirección por la que llegó el pedido.
  process.env.PASCAL_EDITOR_ORIGIN ??= `http://${request.headers.get('host') ?? 'localhost:3100'}`
  return mcpHandler()(request)
}

export { handle as DELETE, handle as GET, handle as POST }
