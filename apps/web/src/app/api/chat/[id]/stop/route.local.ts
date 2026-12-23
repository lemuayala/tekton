import { stopTurn } from '@/server/assistant'
import { onlyLocal } from '@/server/only-local'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** Frena a la IA. Lo que ya construyó queda; el pedido en curso termina avisando que se frenó. */
export async function POST(request: Request, ctx: RouteContext<'/api/chat/[id]/stop'>) {
  const refused = onlyLocal(request)
  if (refused) return refused
  stopTurn((await ctx.params).id)
  return new Response(null, { status: 204 })
}
