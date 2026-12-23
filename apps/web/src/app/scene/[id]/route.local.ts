import { redirect } from 'next/navigation'
import { onlyLocal } from '@/server/only-local'

/** Pascal le da a la IA enlaces /scene/<id>: llevan al proyecto de Tekton. */
export async function GET(request: Request, ctx: RouteContext<'/scene/[id]'>) {
  return onlyLocal(request) ?? redirect(`/proyecto/${(await ctx.params).id}`)
}
