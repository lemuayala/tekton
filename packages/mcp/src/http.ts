import { randomUUID } from 'node:crypto'
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/server'
import type { SceneStore } from '@tekton/storage'
import { createTektonMcpServer } from './server'

const MAX_SESSIONS = 32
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

const refuse = (status: number, message: string) =>
  Response.json({ jsonrpc: '2.0', id: null, error: { code: -32_000, message } }, { status })

/** MCP por HTTP: una sesión por cliente, porque cada uno tiene su escena cargada entre llamadas. */
export function createMcpHttpHandler(store: SceneStore): (request: Request) => Promise<Response> {
  const sessions = new Map<string, WebStandardStreamableHTTPServerTransport>()

  return async (request) => {
    if (!isLocalRequest(request)) return refuse(403, 'Solo se aceptan conexiones desde esta computadora')
    const id = request.headers.get('mcp-session-id')
    if (id) {
      const session = sessions.get(id)
      // 404 le dice al cliente que empiece otra sesión (por ejemplo, si la app se reinició).
      if (!session) return refuse(404, 'Sesión vencida')
      sessions.delete(id)
      sessions.set(id, session)
      return session.handleRequest(request)
    }
    if (request.method !== 'POST') return refuse(405, 'Falta iniciar la sesión')

    const transport = new WebStandardStreamableHTTPServerTransport({
      sessionIdGenerator: () => randomUUID(),
      onsessioninitialized: (sessionId) => {
        sessions.set(sessionId, transport)
        const oldest = sessions.keys().next().value
        if (sessions.size > MAX_SESSIONS && oldest) void sessions.get(oldest)?.close()
      },
    })
    transport.onclose = () => {
      if (transport.sessionId) sessions.delete(transport.sessionId)
    }
    await createTektonMcpServer(store).connect(transport)
    const response = await transport.handleRequest(request)
    if (!transport.sessionId) await transport.close()
    return response
  }
}
