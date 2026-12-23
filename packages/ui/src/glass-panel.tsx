import { type GlassCardVariantProps, glassCardVariants } from '@lemuayala/glass-ui-core'
import type { ComponentPropsWithoutRef, ElementType } from 'react'
import { cn } from './cn'

type GlassPanelProps<T extends ElementType> = {
  as?: T
  /** Smoked: denso, para paneles con mucho texto. Liquid: más transparente, para chrome flotante. */
  preset?: 'smoked' | 'liquid'
} & Omit<GlassCardVariantProps, 'theme'> &
  Omit<ComponentPropsWithoutRef<T>, 'as'>

const PRESETS = {
  smoked: { blur: 'lg', intensity: 'strong', border: 'subtle', rounded: '3xl', shadow: 'lg' },
  liquid: { blur: 'xl', intensity: 'subtle', border: 'subtle', rounded: '3xl', shadow: 'lg' },
} as const

/** Panel de vidrio oscuro sobre las variantes de Glass UI. Es la pieza base del chrome que flota sobre la escena 3D. */
export function GlassPanel<T extends ElementType = 'div'>({
  as,
  preset = 'smoked',
  blur,
  rounded,
  intensity,
  border,
  padding,
  shadow,
  tint,
  className,
  ...rest
}: GlassPanelProps<T>) {
  const Component: ElementType = as ?? 'div'
  const base = PRESETS[preset]
  return (
    <Component
      className={cn(
        'tk-glass border text-tk-text',
        glassCardVariants({
          theme: 'dark',
          blur: blur ?? base.blur,
          rounded: rounded ?? base.rounded,
          intensity: intensity ?? base.intensity,
          border: border ?? base.border,
          padding: padding ?? 'md',
          shadow: shadow ?? base.shadow,
          tint: tint ?? 'none',
        }),
        className,
      )}
      {...rest}
    />
  )
}
