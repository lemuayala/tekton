'use client'

import { type RefObject, useEffect, useRef } from 'react'

/** Qué valor le toca a un elemento según dónde está en la pantalla. */
type Measure = (box: DOMRect, screen: number) => number

interface Follower {
  element: HTMLElement
  measure: Measure
  apply: (value: number) => void
  speed: number
  value: number | undefined
}

const followers = new Set<Follower>()
let frame = 0
let last = 0

function step(now: number) {
  const seconds = Math.min(0.1, (now - last) / 1000)
  last = now
  let moving = false
  for (const follower of followers) {
    const { element, measure, apply, speed, value } = follower
    const target = measure(element.getBoundingClientRect(), window.innerHeight)
    if (value === target) continue
    const gap = target - (value ?? target)
    const next = Math.abs(gap) < 5e-4 ? target : target - gap * Math.exp(-speed * seconds)
    follower.value = next
    apply(next)
    if (next !== target) moving = true
  }
  frame = moving ? requestAnimationFrame(step) : 0
}

/** Un solo reloj para toda la página, que se apaga cuando nada se mueve. */
function run() {
  if (frame) return
  last = performance.now()
  frame = requestAnimationFrame(step)
}

/**
 * Ata un valor a cuánto se bajó la página y lo suaviza: la rueda del mouse avanza a los saltos y la animación no. Al subir
 * va para atrás. `speed` es cuán rápido alcanza a la página.
 */
export function scrub(element: HTMLElement, measure: Measure, apply: (value: number) => void, speed = 9) {
  const follower: Follower = { element, measure, apply, speed, value: undefined }
  if (followers.size === 0) {
    window.addEventListener('scroll', run, { passive: true })
    window.addEventListener('resize', run)
  }
  followers.add(follower)
  run()
  return () => {
    followers.delete(follower)
    if (followers.size > 0) return
    window.removeEventListener('scroll', run)
    window.removeEventListener('resize', run)
    cancelAnimationFrame(frame)
    frame = 0
  }
}

export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value))

export const wantsStillness = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Cuánto se recorrió de un tramo que deja su contenido quieto en la pantalla: 0 al llegar y 1 al soltarlo. */
export const pinned: Measure = (box, screen) => clamp(-box.top / Math.max(1, box.height - screen))

/** De 0 a 1 mientras el elemento entra por abajo de la pantalla. */
export const entering: Measure = (box, screen) => clamp((screen * 0.94 - box.top) / (screen * 0.42))

/** Le escribe al elemento `--in`, de 0 a 1 mientras entra. Para quien pidió menos movimiento no escribe nada. */
export function useEntering<T extends HTMLElement>(): RefObject<T | null> {
  const ref = useRef<T>(null)
  useEffect(() => {
    const element = ref.current
    if (!element || wantsStillness()) return
    return scrub(element, entering, (value) => element.style.setProperty('--in', value.toFixed(4)))
  }, [])
  return ref
}
