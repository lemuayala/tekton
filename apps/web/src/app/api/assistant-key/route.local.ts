import { checkKey } from '@tekton/assistant'
import { z } from 'zod'
import { chatError, claudeUrl, keys } from '@/server/assistant'
import { onlyLocal } from '@/server/only-local'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const KeyInput = z.object({
  key: z
    .string()
    .trim()
    .regex(/^sk-ant-[\w-]{10,}$/),
})

/** Dice si hay una clave guardada; la clave nunca vuelve al navegador. */
export async function GET(request: Request) {
  return onlyLocal(request) ?? Response.json({ configured: (await keys.read()) !== null })
}

export async function PUT(request: Request) {
  const refused = onlyLocal(request)
  if (refused) return refused
  const parsed = KeyInput.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return chatError('invalid_key', 400)
  const problem = await checkKey(parsed.data.key, claudeUrl())
  if (problem) return chatError(problem, 422)
  await keys.write(parsed.data.key)
  return Response.json({ configured: true })
}

export async function DELETE(request: Request) {
  const refused = onlyLocal(request)
  if (refused) return refused
  await keys.clear()
  return Response.json({ configured: false })
}
