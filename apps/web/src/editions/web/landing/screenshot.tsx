import { cn } from '@tekton/ui'
import { type Shot, srcSet } from './content'

export function Screenshot({ photo, alt, sizes, className }: Shot & { sizes: string; className?: string }) {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-xl border border-white/15 bg-tk-bg shadow-[0_40px_120px_-30px_rgb(249_115_22/0.28)] md:rounded-2xl',
        className,
      )}
    >
      {/* En el celular, solo la parte 3D: la pantalla entera quedaría ilegible. */}
      {/* biome-ignore lint/performance/noImgElement: el optimizador está apagado (docs/portada.md); los tamaños ya vienen hechos. */}
      <img
        src={photo[1].src}
        srcSet={srcSet(photo)}
        sizes={sizes}
        width={photo[1].width}
        height={photo[1].height}
        alt={alt}
        loading="lazy"
        decoding="async"
        className="aspect-square max-h-[42svh] w-full object-cover object-right md:aspect-[16/10] lg:max-h-none"
      />
    </div>
  )
}
