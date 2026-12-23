import 'server-only'
import { createFileConversationStore, createFileKeyStore, runTurn } from '@tekton/assistant'
import type { ChatErrorCode, ChatEvent, ChatRequest } from '@tekton/domain'
import { isLocalRequest } from '@tekton/mcp'
import { sceneStore } from './scene-store'

export const keys = createFileKeyStore()
export const conversations = createFileConversationStore()

/** Solo para las pruebas: apunta a una IA simulada en esta computadora. */
export const claudeUrl = () => process.env.TEKTON_CLAUDE_URL

const globalForChat = globalThis as { __tektonChats?: Map<string, AbortController> }
/** Un pedido a la vez por proyecto, también con dos pestañas abiertas. */
const running = () => {
  globalForChat.__tektonChats ??= new Map()
  return globalForChat.__tektonChats
}
export const isBusy = (projectId: string) => running().has(projectId)
export const stopTurn = (projectId: string) => running().get(projectId)?.abort()

/** El chat gasta plata de la persona: nadie de afuera de esta computadora, ni otra página web, puede usarlo. */
export function onlyLocal(request: Request): Response | null {
  return isLocalRequest(request) ? null : Response.json({ error: 'forbidden' }, { status: 403 })
}

export const chatError = (code: ChatErrorCode, status: number) =>
  Response.json({ type: 'error', code, kept: false } satisfies ChatEvent, { status })

/** Responde un evento por renglón (NDJSON). Si la persona cierra la página, se corta también el pedido a la IA. */
export function streamTurn(projectId: string, request: ChatRequest, apiKey: string): Response {
  const stop = new AbortController()
  running().set(projectId, stop)
  let listening = true
  const turn = runTurn({
    apiKey,
    baseURL: claudeUrl(),
    scenes: sceneStore(),
    conversations,
    projectId,
    request,
    signal: stop.signal,
  })
  const encoder = new TextEncoder()
  const line = (event: ChatEvent) => encoder.encode(`${JSON.stringify(event)}\n`)
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const event of turn) if (listening) controller.enqueue(line(event))
      } catch (error) {
        console.error('[tekton] Falló el chat', error)
        if (listening) controller.enqueue(line({ type: 'error', code: 'failed', kept: false }))
      } finally {
        running().delete(projectId)
        if (listening) controller.close()
      }
    },
    cancel() {
      listening = false
      stop.abort()
    },
  })
  return new Response(body, {
    headers: { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store' },
  })
}
