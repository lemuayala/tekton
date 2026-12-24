import { TRANSCODER_FILES, transcoderFile } from '@/lib/basis-transcoder'

export const dynamic = 'force-static'
export const dynamicParams = false
export const generateStaticParams = () => TRANSCODER_FILES.map((archivo) => ({ archivo }))

/** Lo que descomprime las texturas del catálogo (ver `lib/basis-transcoder.ts`). */
export async function GET(_request: Request, ctx: RouteContext<'/texturas/[archivo]'>) {
  const { archivo } = await ctx.params
  const file = await transcoderFile(archivo)
  if (!file) return new Response(null, { status: 404 })
  return new Response(file.body, {
    headers: { 'Content-Type': file.type, 'Cache-Control': 'public, max-age=86400' },
  })
}
