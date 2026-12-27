'use client'

import { northRotationRad } from '@tekton/domain'
import type { ShowcaseComponent, ShowcaseControls, ShowcaseScene, Take } from '@tekton/pascal-host/showcase'
import { layDown, lensOf } from '@tekton/pascal-host/showcase-camera'
import { Button, ButtonLink, cn } from '@tekton/ui'
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { type Photo, srcSet, WIDTH } from '../content'
import { canShow3d, crashedBefore, loadsAlone, noteRunning, whenIdle } from '../device'
import { COVER, COVER_PHONE, FRONT_BEARING, GARDEN, HERO_LENS, HERO_PHONE_LENS, HOUSE, PLACE } from '../house'
import { HouseControls } from '../house-controls'
import { Check, ChevronDown, Cube } from '../icons'
import hero from '../images/hero.webp'
import heroSmall from '../images/hero-1200.webp'
import heroPhone from '../images/hero-celular.webp'
import heroPhoneSmall from '../images/hero-celular-800.webp'
import styles from '../motion.module.css'
import { photoHour } from '../photo-hour'
import { Words } from '../reveal'
import { clamp, scrub, wantsStillness } from '../scrub'
import { SHEET } from './blueprint'
import { PlanSheet } from './plan-sheet'
import { Rescue } from './rescue'
import { END, type Film, REHEARSAL, rollFilm, SCENES } from './script'
import { STILLS } from './stills'

const PHONE = '(max-width: 767px)'
const PHOTO: Photo = [heroSmall, hero]
const PHOTO_PHONE: Photo = [heroPhoneSmall, heroPhone]
const PROMISES = ['Gratis', 'Sin cuenta', 'Se guarda en tu navegador']
/** Pantallas de más al final, para quedarse con la casa quieta mientras se la recorre. */
const LINGER = 0.8
const DAY = 1440

type Stage = 'photo' | 'loading' | 'live' | 'failed'
interface House3d {
  View: ShowcaseComponent
  scene: ShowcaseScene
}

/** Cuánto entró y cuánto se fue algo que se ve en ese tramo de la película. */
const passage = (at: number, [enter, shown, leave, gone]: readonly [number, number, number, number]) => ({
  in: clamp((at - enter) / (shown - enter)),
  out: clamp((at - leave) / (gone - leave)),
})

const clock = (minutes: number) => {
  const total = Math.floor(minutes) % DAY
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

/**
 * El comienzo de la portada: bajar la página lleva la cámara por la casa y al final la casa queda para recorrerla. La
 * foto carga primero, el 3D llega por atrás, y donde no hay 3D pasan fotos de los mismos momentos.
 */
export function FilmHero() {
  const section = useRef<HTMLElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  const sheet = useRef<SVGSVGElement>(null)
  const plan = useRef<HTMLDivElement>(null)
  const time = useRef<HTMLSpanElement>(null)
  const controls = useRef<ShowcaseControls>(null)
  const film = useRef<Film | null>(null)
  const at = useRef(0)
  const [dusk] = useState(() => photoHour(new Date()))
  const take = useRef<Take>(rollFilm(1.6, dusk).takeAt(0))
  const [rehearsal, setRehearsal] = useState<readonly Take[]>([])
  const [stage, setStage] = useState<Stage>('photo')
  const [offered, setOffered] = useState(false)
  const [asked, setAsked] = useState(false)
  const [house, setHouse] = useState<House3d | null>(null)
  const [ended, setEnded] = useState(false)
  const [started, setStarted] = useState(false)
  const [visible, setVisible] = useState(true)
  const [view, setView] = useState(GARDEN)
  const [minutes, setMinutes] = useState(dusk)
  const [bearing, setBearing] = useState(FRONT_BEARING)
  const sunMinutes = useDeferredValue(minutes)
  const site = useMemo(
    () => ({ ...PLACE, northRotation: northRotationRad({ frontBearingDeg: bearing }) }),
    [bearing],
  )

  const load = useCallback(async () => {
    setStage((now) => (now === 'photo' ? 'loading' : now))
    try {
      const [View, copy] = await Promise.all([
        import('@tekton/pascal-host/showcase').then((m) => m.loadShowcase()),
        import('../casa-de-muestra.tekton.json'),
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
    if (!loadsAlone() || crashedBefore()) return
    // Después de la página: la foto, las letras y los botones van primero.
    let cancel = () => {}
    const later = () => {
      cancel = whenIdle(() => void load())
    }
    if (document.readyState === 'complete') later()
    else window.addEventListener('load', later, { once: true })
    return () => {
      window.removeEventListener('load', later)
      cancel()
    }
  }, [load])

  const running = house !== null
  useEffect(() => (running ? noteRunning() : undefined), [running])

  const giveUp = useCallback(() => {
    setHouse(null)
    setStage('failed')
  }, [])

  useEffect(() => {
    const element = section.current
    if (!element) return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry?.isIntersecting ?? true))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const reset = useCallback(() => {
    setView({ ...GARDEN })
    setMinutes(dusk)
    setBearing(FRONT_BEARING)
  }, [dusk])

  /** Pone la página en un momento de la película: la cámara, el plano, los textos y el reloj. */
  const show = useCallback((when: number) => {
    const root = section.current
    const box = frame.current
    const { current: reel } = film
    if (!root || !box || !reel) return
    at.current = when
    const now = reel.takeAt(when)
    take.current = now
    controls.current?.wake()

    const { clientWidth: width, clientHeight: height } = box
    const planShown = reel.planAt(when)
    if (plan.current) {
      plan.current.style.opacity = planShown.toFixed(3)
      plan.current.style.visibility = planShown > 0 ? 'visible' : 'hidden'
    }
    if (planShown > 0 && sheet.current) {
      const { fov, tilt } = lensOf(isPhone() ? HERO_PHONE_LENS : HERO_LENS, width, height)
      sheet.current.style.transform = layDown(SHEET, now.view, { fov, tilt: now.photo * tilt }, width, height)
      sheet.current.style.setProperty('--ink', reel.inkAt(when).toFixed(3))
    }

    let shade = 0
    for (const { id, shown } of SCENES) {
      const text = root.querySelector<HTMLElement>(`[data-escena="${id}"]`)
      const seen = passage(when, shown)
      shade = Math.max(shade, seen.in * (1 - seen.out))
      if (!text) continue
      text.style.setProperty('--in', seen.in.toFixed(3))
      text.style.setProperty('--out', seen.out.toFixed(3))
      text.style.visibility = seen.in > 0 && seen.out < 1 ? 'visible' : 'hidden'
    }
    for (const [i, still] of root.querySelectorAll<HTMLElement>('[data-toma]').entries()) {
      const from = STILLS[i]?.at ?? 0
      const before = STILLS[i - 1]?.at ?? 0
      const next = STILLS[i + 1]?.at ?? END
      const middle = (from + before) / 2
      still.style.opacity = clamp((when - middle + 0.2) / 0.4).toFixed(3)
      still.style.transform = `scale(${(1.02 + 0.12 * clamp((when - middle) / (next - middle))).toFixed(4)})`
    }
    const intro = clamp((when - 0.15) / 0.65)
    root.style.setProperty('--intro', intro.toFixed(3))
    root.style.setProperty('--shade', shade.toFixed(3))
    root.style.setProperty(
      '--ride',
      (clamp((when - 0.8) / 0.3) * clamp((END - 0.15 - when) / 0.3)).toFixed(3),
    )
    root.style.setProperty('--hour', ((now.minutes % DAY) / DAY).toFixed(4))
    if (time.current) time.current.textContent = clock(now.minutes)
    setStarted(intro >= 1)
    setEnded(when >= END - 0.02)
  }, [])

  useEffect(() => {
    const root = section.current
    const box = frame.current
    if (!root || !box) return
    const roll = () => {
      const aspect = box.clientWidth / Math.max(1, box.clientHeight)
      film.current = rollFilm(aspect, dusk)
      setRehearsal(REHEARSAL.map((moment) => rollFilm(aspect, dusk).takeAt(moment)))
      show(at.current)
    }
    roll()
    const observer = new ResizeObserver(roll)
    observer.observe(box)
    // Para quien pidió menos movimiento no hay película: queda la foto, y la casa para girarla.
    const stop = wantsStillness()
      ? undefined
      : scrub(
          root,
          (place) => {
            const travel = Math.max(1, place.height - box.clientHeight)
            return clamp((-place.top / travel) * (END + LINGER), 0, END)
          },
          show,
          6,
        )
    return () => {
      observer.disconnect()
      stop?.()
    }
  }, [dusk, show])

  // Al volver para arriba, la casa se acomoda sola para seguir la película.
  useEffect(() => {
    if (!ended) reset()
  }, [ended, reset])

  // Las tomas recién aparecen al empezar a bajar: hay que acomodarlas una vez aunque la página ya esté quieta.
  useEffect(() => {
    if (started) show(at.current)
  }, [started, show])

  const live = stage === 'live'
  const still = typeof window !== 'undefined' && house !== null && wantsStillness()
  const [touring, setTouring] = useState(false)
  const free = still ? touring : ended
  const exploring = live && free

  const explore = () => {
    setAsked(true)
    if (stage === 'photo') void load()
    if (wantsStillness()) return setTouring(true)
    const root = section.current
    const box = frame.current
    if (!root || !box) return
    const travel = root.offsetHeight - box.clientHeight
    window.scrollTo({ top: root.offsetTop + travel * ((END + 0.3) / (END + LINGER)), behavior: 'smooth' })
  }

  return (
    <section
      ref={section}
      id="inicio"
      aria-label="La casa de muestra"
      data-stage={stage}
      data-libre={exploring}
      className="relative -mt-[68px] h-[100svh] bg-[#0c0a09] motion-safe:h-[1000svh] motion-safe:md:h-[1260svh]"
    >
      {/* En el celular va un poco más alto: al esconder su barra, algunos navegadores (Brave) muestran más página que
          `100lvh` y abajo quedaba una franja negra. */}
      <div
        ref={frame}
        className="sticky top-0 h-[100lvh] overflow-hidden motion-safe:pointer-coarse:h-[calc(100lvh+5.5rem)] motion-reduce:h-[100svh]"
      >
        <div className={cn('absolute inset-0 transition-opacity duration-1000', live && 'opacity-0')}>
          <Picture wide={PHOTO} tall={PHOTO_PHONE} first />
          {!live && started
            ? STILLS.map(({ at: moment, wide, tall }) => (
                <div key={moment} data-toma className="absolute inset-0 opacity-0">
                  <Picture wide={wide} tall={tall} />
                </div>
              ))
            : null}
        </div>

        {house ? (
          <div
            className={cn(
              'absolute inset-0 transition-opacity duration-1000',
              live ? 'opacity-100' : 'opacity-0',
              !exploring && 'pointer-events-none',
            )}
          >
            <Rescue onFail={giveUp}>
              <house.View
                scene={house.scene}
                house={HOUSE}
                photo={isPhone() ? HERO_PHONE_LENS : HERO_LENS}
                take={take}
                playing={!free}
                rehearsal={rehearsal}
                view={view}
                cover={isPhone() ? COVER_PHONE : COVER}
                minutes={sunMinutes}
                site={site}
                visible={visible}
                still={still}
                controls={controls}
                onReady={() => setStage('live')}
                onFail={giveUp}
              />
            </Rescue>
          </div>
        ) : null}

        <div ref={plan} className="invisible absolute inset-0 overflow-hidden bg-[#0a1b30]/95 opacity-0">
          <PlanSheet ref={sheet} />
        </div>

        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgb(12_10_9/0.78)_0%,rgb(12_10_9/0.5)_36%,transparent_56%,transparent_76%,#0c0a09_100%)] opacity-[calc(1-var(--intro,0))]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(0deg,rgb(12_10_9/0.92)_0%,rgb(12_10_9/0.6)_32%,transparent_58%)] opacity-[var(--shade,0)] md:bg-[linear-gradient(90deg,rgb(12_10_9/0.86)_0%,rgb(12_10_9/0.55)_34%,transparent_62%)]"
        />

        <div className="pointer-events-none absolute inset-x-0 top-0 h-[100svh]">
          <div
            inert={started || exploring}
            className={cn(
              WIDTH,
              styles.intro,
              'absolute inset-x-0 top-0 flex flex-col items-start gap-4 pt-[104px] md:items-center md:pt-28 md:text-center [&_a]:pointer-events-auto',
              exploring && 'invisible',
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
              Dibujala en 3D, mirá cómo le da el sol y llevale a tu arquitecto algo que pueda abrir y
              corregir.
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

          <div className="motion-reduce:hidden">
            {SCENES.map(({ id, title, text }) => (
              <div
                key={id}
                data-escena={id}
                className={cn(
                  WIDTH,
                  styles.scene,
                  'invisible absolute inset-x-0 bottom-24 flex flex-col gap-3 md:bottom-auto md:top-1/2 md:-translate-y-1/2 md:gap-5',
                )}
              >
                <h2 className="max-w-[11ch] text-balance text-[2.5rem] font-semibold leading-[1.02] tracking-[-0.035em] md:text-6xl lg:text-7xl">
                  <Words>{title}</Words>
                </h2>
                <p className={cn(styles.sceneText, 'max-w-sm text-pretty text-base text-tk-text md:text-xl')}>
                  {text}
                </p>
              </div>
            ))}
            <div
              aria-hidden
              className="absolute right-5 top-[88px] flex items-center gap-3 rounded-full border border-white/15 bg-tk-bg/70 py-1.5 pl-1.5 pr-4 opacity-[var(--ride,0)] md:bottom-10 md:right-8 md:top-auto"
            >
              <span className={styles.dial} />
              <span ref={time} className="font-mono text-sm tabular-nums" />
            </div>
          </div>

          <div
            className={cn(WIDTH, 'absolute inset-x-0 bottom-5 flex flex-col items-center gap-3 md:bottom-9')}
          >
            {exploring ? (
              <>
                <p className="text-balance text-center text-2xl font-semibold tracking-tight drop-shadow-[0_2px_12px_rgb(0_0_0/0.8)] md:text-4xl">
                  Ahora recorrela vos.
                </p>
                <HouseControls
                  minutes={minutes}
                  onMinutes={setMinutes}
                  bearing={bearing}
                  onBearing={setBearing}
                  onView={(next) => setView({ ...next })}
                  onTurn={(amount) => controls.current?.turn(amount)}
                  onZoom={(factor) => controls.current?.zoom(factor)}
                  onReset={reset}
                />
              </>
            ) : null}
            {!started && !exploring ? (
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-2 text-sm font-medium motion-reduce:hidden">
                  <ChevronDown className={styles.cue} />
                  <span>
                    Bajá<span className="max-md:hidden"> para entrar</span>
                  </span>
                </span>
                {offered ? (
                  <Button
                    variant="glass"
                    className="pointer-events-auto whitespace-nowrap bg-tk-bg/70"
                    onClick={explore}
                  >
                    <Cube />
                    Ir directo a la casa en 3D
                  </Button>
                ) : null}
              </div>
            ) : null}
            {ended && !live && offered && stage === 'photo' ? (
              <Button variant="glass" size="lg" className="pointer-events-auto bg-tk-bg/70" onClick={explore}>
                <Cube />
                Girar esta casa en 3D
              </Button>
            ) : null}
            {(stage === 'loading' && (asked || ended)) || (stage === 'failed' && ended) ? (
              <p
                role="status"
                className="rounded-full bg-tk-bg/80 px-4 py-2 text-center text-sm text-tk-text"
              >
                {stage === 'loading'
                  ? 'Armando la casa en 3D…'
                  : 'Este navegador no pudo mostrar la casa en 3D. Las fotos son de la misma casa.'}
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  )
}

const isPhone = () => window.matchMedia(PHONE).matches

function Picture({ wide, tall, first = false }: { wide: Photo; tall: Photo; first?: boolean }) {
  const [, large] = wide
  return (
    <picture>
      <source media={PHONE} srcSet={srcSet(tall)} sizes="100vw" />
      <img
        src={large.src}
        srcSet={srcSet(wide)}
        sizes="100vw"
        width={large.width}
        height={large.height}
        fetchPriority={first ? 'high' : 'auto'}
        alt={first ? 'Una casa diseñada en Tekton al anochecer, con las luces encendidas y la pileta' : ''}
        className="size-full object-cover object-bottom"
      />
    </picture>
  )
}
