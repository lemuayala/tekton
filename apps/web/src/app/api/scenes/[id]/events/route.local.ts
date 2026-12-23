import { onlyLocal } from '@/server/only-local'
import { sceneStore } from '@/server/scene-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const KEEP_ALIVE_MS = 25_000

/** Avisa al editor abierto (Server-Sent Events) cada vez que la IA guarda una versión nueva de la escena. */
export async function GET(request: Request, ctx: RouteContext<'/api/scenes/[id]/events'>) {
  const refused = onlyLocal(request)
  if (refused) return refused
  const { id } = await ctx.params
  const store = sceneStore()
  const scene = await store.load(id)
  if (!scene) return new Response(null, { status: 404 })

  const encoder = new TextEncoder()
  let stop = () => {}
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (text: string) => controller.enqueue(encoder.encode(text))
      const sendVersion = (version: number) => send(`data: ${JSON.stringify({ version })}\n\n`)
      const unsubscribe = store.subscribe(id, ({ version }) => sendVersion(version))
      const keepAlive = setInterval(() => send(': sigo acá\n\n'), KEEP_ALIVE_MS)
      stop = () => {
        clearInterval(keepAlive)
        unsubscribe()
      }
      request.signal.addEventListener('abort', () => {
        stop()
        controller.close()
      })
      // Al reconectar pudo haber cambios en el medio: la versión actual alcanza para ponerse al día.
      sendVersion(scene.version)
    },
    cancel: () => stop(),
  })
  return new Response(stream, {
    headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform' },
  })
}
