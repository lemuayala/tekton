import type { ComponentPropsWithoutRef } from 'react'
import { cn } from './cn'

interface ButtonLook {
  variant?: 'primary' | 'glass' | undefined
  size?: 'md' | 'lg' | undefined
}

type ButtonProps = ComponentPropsWithoutRef<'button'> & ButtonLook
type ButtonLinkProps = ComponentPropsWithoutRef<'a'> & ButtonLook

const VARIANTS = {
  primary:
    'bg-tk-accent text-tk-on-accent shadow-[0_10px_28px_-10px_rgb(249_115_22/0.7)] hover:brightness-110',
  glass: 'tk-glass border border-white/15 bg-white/5 text-tk-text backdrop-blur-lg hover:bg-white/10',
} as const

const SIZES = { md: 'h-10 px-4 text-sm', lg: 'h-12 px-6 text-[15px]' } as const

const buttonClass = ({ variant = 'primary', size = 'md' }: ButtonLook, className?: string) =>
  cn(
    'inline-flex items-center justify-center gap-2 rounded-full font-semibold transition active:scale-[0.97] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tk-link',
    VARIANTS[variant],
    SIZES[size],
    className,
  )

/** Botón con las dos variantes de las maquetas: naranja Sunset (acción principal) y vidrio. */
export function Button({ variant, size, className, type = 'button', ...rest }: ButtonProps) {
  return <button type={type} className={buttonClass({ variant, size }, className)} {...rest} />
}

/** El mismo botón, cuando lleva a otro lugar. */
export function ButtonLink({ variant, size, className, ...rest }: ButtonLinkProps) {
  return <a className={buttonClass({ variant, size }, className)} {...rest} />
}
