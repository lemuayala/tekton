import { NextResponse } from 'next/server'
import { CreateSceneInput, createSceneService } from '@/server/scene-service'
import { sceneStore } from '@/server/scene-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  const scenes = await createSceneService(sceneStore()).list()
  return NextResponse.json({ scenes })
}

export async function POST(request: Request) {
  const parsed = CreateSceneInput.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'invalid_input' }, { status: 400 })
  const meta = await createSceneService(sceneStore()).create(parsed.data)
  return NextResponse.json(meta, { status: 201 })
}
