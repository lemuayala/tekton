import { ChatRequest, type ChatTranscript } from '@tekton/domain'
import { chatError, conversations, isBusy, keys, streamTurn } from '@/server/assistant'
import { onlyLocal } from '@/server/only-local'
import { sceneStore } from '@/server/scene-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type Context = RouteContext<'/api/chat/[id]'>

const projectExists = async (id: string) => (await sceneStore().load(id)) !== null

export async function GET(request: Request, ctx: Context) {
  const { id } = await ctx.params
  const refused = onlyLocal(request)
  if (refused) return refused
  if (!(await projectExists(id))) return Response.json({ error: 'not_found' }, { status: 404 })
  const { entries, costUsd } = await conversations.load(id)
  return Response.json({ entries, costUsd } satisfies ChatTranscript)
}

export async function POST(request: Request, ctx: Context) {
  const { id } = await ctx.params
  const refused = onlyLocal(request)
  if (refused) return refused
  const parsed = ChatRequest.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return Response.json({ error: 'invalid_input' }, { status: 400 })
  if (!(await projectExists(id))) return Response.json({ error: 'not_found' }, { status: 404 })
  const apiKey = await keys.read()
  if (!apiKey) return chatError('no_key', 401)
  if (isBusy(id)) return chatError('busy', 409)
  return streamTurn(id, parsed.data, apiKey)
}

/** Chat nuevo: borra la charla y sus fotos de esta computadora. La casa no se toca. */
export async function DELETE(request: Request, ctx: Context) {
  const { id } = await ctx.params
  const refused = onlyLocal(request)
  if (refused) return refused
  if (isBusy(id)) return chatError('busy', 409)
  await conversations.clear(id)
  return new Response(null, { status: 204 })
}
