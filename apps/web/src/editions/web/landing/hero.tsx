'use client'

import { northRotationRad } from '@tekton/domain'
import type { ShowcaseComponent, ShowcaseControls, ShowcaseScene } from '@tekton/pascal-host/showcase'
import { Button, ButtonLink, cn } from '@tekton/ui'
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { type Photo, srcSet, WIDTH } from './content'
import { canShow3d, startsAlone } from './device'
import {
  COVER,
  COVER_PHONE,
  FRONT_BEARING,
  GARDEN,
  HERO_LENS,
  HERO_PHONE_LENS,
  HOURS,
  HOUSE,
  PLACE,
} from './house'
import { HouseControls } from './house-controls'
import { Check, Cube } from './icons'
import hero from './images/hero.webp'
import heroSmall from './images/hero-1200.webp'
import heroPhone from './images/hero-celular.webp'
import heroPhoneSmall from './images/hero-celular-800.webp'
import styles from './landing.module.css'
import { photoHour } from './photo-hour'

const PHONE = '(max-width: 767px)'
const PHOTO: Photo = [heroSmall, hero]
const PHOTO_PHONE: Photo = [heroPhoneSmall, heroPhone]
const PROMISES = ['Gratis', 'Sin cuenta', 'Se guarda en tu navegador']

type Stage = 'photo' | 'loading' | 'live' | 'failed'
interface House3d {
  View: ShowcaseComponent
  scene: ShowcaseScene
}

/** El comienzo de la portada: la foto carga primero y, donde se puede, se convierte en la misma casa en 3D. */
export function Hero() {
  const section = useRef<HTMLElement>(null)
  const controls = useRef<ShowcaseControls>(null)
  const [stage, setStage] = useState<Stage>('photo')
  const [offered, setOffered] = useState(false)
  const [house, setHouse] = useState<House3d | null>(null)
  const [exploring, setExploring] = useState(false)
  const [visible, setVisible] = useState(true)
  const [view, setView] = useState(GARDEN)
  const [minutes, setMinutes] = useState(HOURS.last)
  const [bearing, setBearing] = useState(FRONT_BEARING)
  const sunMinutes = useDeferredValue(minutes)
  const site = useMemo(
    () => ({ ...PLACE, northRotation: northRotationRad({ frontBearingDeg: bearing }) }),
    [bearing],
  )

  const load = useCallback(async () => {
    setStage('loading')
    setMinutes(photoHour(new Date()))
    try {
      const [View, copy] = await Promise.all([
        import('@tekton/pascal-host/showcase').then((m) => m.loadShowcase()),
        import('./casa-de-muestra.tekton.json'),
      ])
      setHouse({ View, scene: copy.default.graph as unknown as ShowcaseScene })
    } catch (error) {
      console.error('[tekton] No se pudo traer la casa en 3D', error)
      setStage('failed')
    }
  }, [])

  useEffect(() => {
    if (!canShow3d()) return
    setOffered(true)
    if (!startsAlone()) return
    // Después de la página: la foto, las letras y los botones van primero.
    let idle = 0
    const later = () => {
      idle = window.requestIdleCallback(() => void load(), { timeout: 3000 })
    }
    if (document.readyState === 'complete') later()
    else window.addEventListener('load', later, { once: true })
    return () => {
      window.removeEventListener('load', later)
      if (idle) window.cancelIdleCallback(idle)
    }
  }, [load])

  useEffect(() => {
    const element = section.current
    if (!element) return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry?.isIntersecting ?? true))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  // Vuelve a la foto entera, con su hora: de día, las letras del comienzo no se leerían.
  const leave = useCallback(() => {
    setExploring(false)
    setView({ ...GARDEN })
    setMinutes(photoHour(new Date()))
    setBearing(FRONT_BEARING)
  }, [])

  useEffect(() => {
    if (!exploring) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') leave()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [exploring, leave])

  const live = stage === 'live'
  const explore = () => setExploring(true)
  const isPhone = () => window.matchMedia(PHONE).matches

  return (
    <section
      ref={section}
      id="inicio"
      data-stage={stage}
      className="relative -mt-[68px] flex h-[100svh] max-h-[1200px] min-h-[700px] flex-col overflow-hidden"
    >
      <div className={cn('absolute inset-0 transition-opacity duration-1000', live && 'opacity-0')}>
        <picture>
          <source media={PHONE} srcSet={srcSet(PHOTO_PHONE)} sizes="100vw" />
          <img
            src={hero.src}
            srcSet={srcSet(PHOTO)}
            sizes="100vw"
            width={hero.width}
            height={hero.height}
            fetchPriority="high"
            alt="Una casa diseñada en Tekton al anochecer, con las luces encendidas y la pileta"
            className="size-full object-cover object-bottom"
          />
        </picture>
      </div>

      {house ? (
        <div
          className={cn(
            'absolute inset-0 transition-opacity duration-1000',
            live ? 'opacity-100' : 'pointer-events-none opacity-0',
          )}
        >
          <house.View
            scene={house.scene}
            house={HOUSE}
            start={GARDEN}
            photo={isPhone() ? HERO_PHONE_LENS : HERO_LENS}
            view={view}
            cover={exploring ? (isPhone() ? COVER_PHONE : COVER) : null}
            minutes={sunMinutes}
            site={site}
            visible={visible}
            still={window.matchMedia('(prefers-reduced-motion: reduce)').matches}
            controls={controls}
            onReady={() => setStage('live')}
            onFail={() => {
              setHouse(null)
              setExploring(false)
              setStage('failed')
            }}
            onGrab={explore}
          />
        </div>
      ) : null}

      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgb(12_10_9/0.78)_0%,rgb(12_10_9/0.5)_36%,transparent_56%,transparent_76%,#0c0a09_100%)] transition-opacity duration-500',
          exploring && 'opacity-0',
        )}
      />

      <div
        inert={exploring}
        className={cn(
          WIDTH,
          styles.words,
          'pointer-events-none relative flex flex-col items-start gap-4 pt-[104px] transition-opacity duration-500 md:items-center md:pt-28 md:text-center [&_a]:pointer-events-auto',
          exploring && 'opacity-0',
        )}
      >
        <p className="text-[13px] font-medium uppercase tracking-[0.1em] text-tk-link">
          Para quien tiene un lote y una idea
        </p>
        <h1
          className={cn(
            styles.title,
            'max-w-4xl text-balance text-[2.6rem] font-semibold leading-[1.03] tracking-[-0.035em] md:text-6xl lg:text-[4.25rem]',
          )}
        >
          Diseñá tu casa <span className="text-[#fb923c]">en tu propio terreno.</span>
        </h1>
        <p className="max-w-xl text-pretty text-lg text-tk-text md:text-xl">
          Dibujala en 3D, mirá cómo le da el sol y llevale a tu arquitecto algo que pueda abrir y corregir.
        </p>
        <div className="flex flex-wrap gap-2 pt-1 md:gap-3 max-md:[&_a]:px-4 max-md:[&_a]:text-sm">
          <ButtonLink href="#empezar" size="lg">
            Empezar mi casa
          </ButtonLink>
          <ButtonLink href="#como-funciona" size="lg" variant="glass">
            Ver cómo funciona
          </ButtonLink>
        </div>
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-tk-text">
          {PROMISES.map((promise) => (
            <li key={promise} className="flex items-center gap-1.5">
              <Check />
              {promise}
            </li>
          ))}
        </ul>
      </div>

      <div
        className={cn(
          WIDTH,
          'pointer-events-none absolute inset-x-0 bottom-[max(1.5rem,calc(700px-100svh+1rem))] flex justify-center md:bottom-[max(2.5rem,calc(700px-100svh+1rem))]',
        )}
      >
        {live ? (
          <HouseControls
            className={exploring ? undefined : 'max-lg:hidden'}
            exploring={exploring}
            minutes={minutes}
            onMinutes={(next) => {
              explore()
              setMinutes(next)
            }}
            bearing={bearing}
            onBearing={(next) => {
              explore()
              setBearing(next)
            }}
            onView={(next) => {
              explore()
              setView({ ...next })
            }}
            onTurn={(amount) => {
              explore()
              controls.current?.turn(amount)
            }}
            onZoom={(factor) => {
              explore()
              controls.current?.zoom(factor)
            }}
            onLeave={leave}
          />
        ) : null}
        {offered && !exploring && (live || stage === 'photo') ? (
          <Button
            variant="glass"
            size="lg"
            className={cn('pointer-events-auto bg-tk-bg/70', live && 'lg:hidden')}
            onClick={() => {
              explore()
              if (!live) void load()
            }}
          >
            <Cube />
            Girar esta casa en 3D
          </Button>
        ) : null}
        {stage === 'loading' || stage === 'failed' ? (
          <p role="status" className="rounded-full bg-tk-bg/70 px-4 py-2 text-sm text-tk-text empty:hidden">
            {stage === 'loading' ? 'Armando la casa en 3D…' : null}
            {stage === 'failed'
              ? 'Este navegador no pudo mostrar la casa en 3D. La foto es de la misma casa.'
              : null}
          </p>
        ) : null}
      </div>
    </section>
  )
}
