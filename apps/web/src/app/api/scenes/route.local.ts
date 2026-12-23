import { NextResponse } from 'next/server'
import { onlyLocal } from '@/server/only-local'
import { CreateSceneInput, createSceneService } from '@/server/scene-service'
import { sceneStore } from '@/server/scene-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const refused = onlyLocal(request)
  if (refused) return refused
  const scenes = await createSceneService(sceneStore()).list()
  return NextResponse.json({ scenes })
}

export async function POST(request: Request) {
  const refused = onlyLocal(request)
  if (refused) return refused
  const parsed = CreateSceneInput.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'invalid_input' }, { status: 400 })
  const meta = await createSceneService(sceneStore()).create(parsed.data)
  return NextResponse.json(meta, { status: 201 })
}
