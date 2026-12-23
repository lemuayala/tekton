import { NextResponse } from 'next/server'
import { onlyLocal } from '@/server/only-local'
import { createSceneService, SaveSceneInput } from '@/server/scene-service'
import { sceneStore } from '@/server/scene-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const STATUS = { not_found: 404, version_conflict: 409, empty_graph_rejected: 409 } as const

export async function GET(request: Request, ctx: RouteContext<'/api/scenes/[id]'>) {
  const refused = onlyLocal(request)
  if (refused) return refused
  const { id } = await ctx.params
  const scene = await createSceneService(sceneStore()).load(id)
  if (!scene) return NextResponse.json({ error: 'not_found' }, { status: 404 })
  return NextResponse.json(scene)
}

export async function PUT(request: Request, ctx: RouteContext<'/api/scenes/[id]'>) {
  const refused = onlyLocal(request)
  if (refused) return refused
  const { id } = await ctx.params
  const parsed = SaveSceneInput.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'invalid_input' }, { status: 400 })
  const ifMatch = request.headers.get('if-match')
  const expectedVersion = ifMatch && /^\d+$/.test(ifMatch) ? Number(ifMatch) : undefined
  const result = await createSceneService(sceneStore()).save(id, parsed.data, expectedVersion)
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: STATUS[result.error] })
  return NextResponse.json(result.meta)
}
