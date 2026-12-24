'use client'

import { cn } from '@tekton/ui'
import { useEffect, useRef } from 'react'
import { STEPS, WIDTH } from './content'
import styles from './motion.module.css'
import { Screenshot } from './screenshot'
import { clamp, pinned, scrub, wantsStillness } from './scrub'

const LAST = STEPS.length - 1
/** Qué parte del recorrido de cada paso queda quieta, para poder leerlo. */
const REST = 0.5
const smooth = (value: number) => value * value * (3 - 2 * value)

/** En qué paso está la página: se queda en cada uno y cruza rápido al siguiente. */
function stepAt(progress: number): number {
  const raw = clamp(progress * (LAST + REST) - REST / 4, 0, LAST)
  const step = Math.min(LAST - 1, Math.floor(raw))
  return step + smooth(clamp((raw - step - REST / 2) / (1 - REST)))
}

/** Los pasos de la app: al bajar, cada captura se levanta y empuja a la anterior hacia el fondo. */
export function Steps() {
  const track = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const element = track.current
    if (!element || wantsStillness()) return
    return scrub(element, pinned, (progress) => {
      const now = stepAt(progress)
      for (const [i, step] of element.querySelectorAll<HTMLElement>('[data-paso]').entries()) {
        const distance = now - i
        step.style.setProperty('--d', distance.toFixed(4))
        step.style.visibility = Math.abs(distance) < 0.995 ? 'visible' : 'hidden'
      }
      for (const [i, bar] of element.querySelectorAll<HTMLElement>('[data-avance]').entries()) {
        bar.style.setProperty('--done', clamp(progress * STEPS.length - i).toFixed(3))
      }
    })
  }, [])

  return (
    <div ref={track} className={styles.track}>
      <div className={styles.pin}>
        <ol className="motion-reduce:flex motion-reduce:flex-col motion-reduce:gap-24">
          {STEPS.map(({ title, text, points, photo, alt }, i) => (
            <li key={title} data-paso className={cn(styles.step, i > 0 && 'motion-safe:invisible')}>
              <div
                className={cn(
                  WIDTH,
                  'flex h-full flex-col-reverse justify-end gap-6 pt-[84px] lg:grid lg:grid-cols-[1fr_1.9fr] lg:items-center lg:gap-14 lg:pt-[68px]',
                )}
              >
                <div className={cn(styles.stepWords, 'flex flex-col gap-3 md:gap-5')}>
                  <span aria-hidden className="font-mono text-sm text-tk-link">
                    {i + 1} / {STEPS.length}
                  </span>
                  <h3 className="text-balance text-3xl font-semibold leading-[1.05] tracking-[-0.03em] md:text-5xl">
                    {title}
                  </h3>
                  <p className="text-pretty text-tk-text-2 md:text-lg">{text}</p>
                  <ul className="flex flex-wrap gap-2 text-[13px] text-tk-text md:text-sm">
                    {points.map((point) => (
                      <li key={point} className="rounded-full border border-white/15 px-3 py-1.5">
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>
                <Screenshot
                  className={cn(styles.stepShot, 'lg:-mr-24 xl:-mr-40')}
                  photo={photo}
                  alt={alt}
                  sizes="(min-width: 1024px) 70vw, 160vw"
                />
              </div>
            </li>
          ))}
        </ol>
        <div
          aria-hidden
          className={cn(WIDTH, 'absolute inset-x-0 bottom-5 flex gap-2 md:bottom-8 motion-reduce:hidden')}
        >
          {STEPS.map(({ title }) => (
            <span key={title} className="h-0.5 flex-1 overflow-hidden rounded-full bg-white/15">
              <span data-avance className={cn(styles.fill, 'block h-full bg-tk-accent')} />
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
