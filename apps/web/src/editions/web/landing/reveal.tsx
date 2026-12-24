'use client'

import { cn } from '@tekton/ui'
import type { CSSProperties, ReactNode } from 'react'
import styles from './motion.module.css'
import { useEntering } from './scrub'

/** Lo de adentro se anima mientras entra en pantalla: ver `--in` en `motion.module.css`. */
export function Reveal({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useEntering<HTMLDivElement>()
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  )
}

interface WordsProps {
  children: string
  /** Desde qué palabra va en naranja. */
  accentFrom?: number
  /** `rise`: cada palabra sube a su lugar. `light`: están todas y se van encendiendo. */
  how?: 'rise' | 'light'
}

/** Un texto que aparece palabra por palabra. Los lectores de pantalla lo leen de corrido. */
export function Words({ children, accentFrom = Number.POSITIVE_INFINITY, how = 'rise' }: WordsProps) {
  const words = children.split(' ').map((word, turn) => ({ word, turn }))
  return (
    <span style={{ '--n': words.length } as CSSProperties}>
      {words.map(({ word, turn }) => (
        <span key={turn}>
          <span
            className={cn(how === 'rise' ? styles.word : styles.lit, turn >= accentFrom && 'text-tk-link')}
            style={{ '--i': turn } as CSSProperties}
          >
            {word}
          </span>{' '}
        </span>
      ))}
    </span>
  )
}
