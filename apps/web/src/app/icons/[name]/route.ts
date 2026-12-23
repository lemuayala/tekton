import { pascalIconSvg } from '@/lib/pascal-icons'

/** Íconos que el editor de Pascal pide por nombre (ver `lib/pascal-icons.ts`). */
export async function GET(_request: Request, ctx: RouteContext<'/icons/[name]'>) {
  const { name } = await ctx.params
  return new Response(pascalIconSvg(name), {
    headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=86400' },
  })
}
