'use client'

import { acquireSceneReadOnlyLease, useScene } from '@pascal-app/core'
import { useViewer, Viewer } from '@pascal-app/viewer'
import { type Ref, type RefObject, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { borrowViewer, showRoof } from './borrow-viewer'
import {
  type Cover,
  type Footprint,
  fitWidth,
  type Lens,
  lensOf,
  type PhotoLens,
  settle,
  type Take,
  turn,
  type View,
  zoom,
} from './camera'
import { Rig } from './rig'

export interface ShowcaseScene {
  nodes: Record<string, unknown>
  rootNodeIds: readonly string[]
  collections?: Record<string, unknown>
  materials?: Record<string, unknown>
}

export interface ShowcaseControls {
  /** Fracción de vuelta: positivo lleva la casa a la derecha. */
  turn: (amount: number) => void
  /** Menos de 1 acerca. */
  zoom: (factor: number) => void
  /** Cambió el cuadro de la película: vuelve a dibujar. */
  wake: () => void
}

interface ShowcaseProps {
  scene: ShowcaseScene
  house: Footprint
  /** El lente de la foto que se ve mientras carga. */
  photo: PhotoLens
  /** El cuadro de la película en el que está la página. Cambia sin volver a pintar: avisar con `wake`. */
  take: RefObject<Take>
  /** Mientras corre la película la casa no se agarra; cuando termina, la mueve la persona. */
  playing: boolean
  rehearsal: readonly Take[]
  view: View
  /** Lo que tapan los mandos mientras la persona mueve la casa. */
  cover: Cover
  /** Hora solar del lugar, en minutos desde la medianoche, cuando ya no corre la película. */
  minutes: number
  site: { lat: number; lng: number; northRotation: number }
  /** Fuera de la pantalla no se dibuja. */
  visible: boolean
  /** Sin movimientos de cámara, para quien pidió menos movimiento. */
  still: boolean
  controls?: Ref<ShowcaseControls>
  onReady: () => void
  onFail: () => void
}

const MAX_WAIT_MS = 25_000
/** Un arrastre de este ancho da la vuelta entera. Para arriba y para abajo es más lento: el recorrido es corto. */
const PIXELS_PER_TURN = { across: 1500, up: 2600 }

/** Deja dicho por qué se vuelve a las fotos: en un teléfono es la única pista. */
const because = (reason: string, error?: unknown) =>
  console.warn(`[tekton] La casa en 3D se apagó: ${reason}`, error ?? '')

const distanceBetween = ([a, b]: PointerEvent[]) =>
  a && b ? Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) : 0

/** Una casa terminada, dibujada en vivo por el motor de Pascal: se gira y se acerca, pero no se edita. */
export function Showcase(props: ShowcaseProps) {
  const {
    scene,
    house,
    photo,
    take,
    playing,
    rehearsal,
    view,
    cover,
    minutes,
    site,
    visible,
    still,
    controls,
  } = props
  const frame = useRef<HTMLDivElement>(null)
  const goal = useRef<View>(view)
  const built = useRef(false)
  const lens = useRef<Lens>({ fov: 50, tilt: 0 })
  const photoLens = useRef<Lens>({ fov: 50, tilt: 0 })
  const activity = useRef(0)
  const aspect = useRef(1)
  const [open, setOpen] = useState(false)
  const [asleep, setAsleep] = useState(false)
  const latest = useRef(props)
  latest.current = props

  const wake = () => {
    activity.current += 1
    setAsleep(false)
  }
  const move = (change: (from: View) => View) => {
    goal.current = settle(change(goal.current), house)
    wake()
  }
  const moveRef = useRef(move)
  moveRef.current = move

  useImperativeHandle(
    controls,
    () => ({
      turn: (amount) => moveRef.current((from) => turn(from, amount, 0, house)),
      zoom: (factor) => moveRef.current((from) => zoom(from, factor)),
      wake: () => {
        activity.current += 1
        setAsleep(false)
      },
    }),
    [house],
  )

  useEffect(() => {
    const giveBack = borrowViewer()
    const release = acquireSceneReadOnlyLease()
    const { nodes, rootNodeIds, collections, materials } = scene
    useScene.getState().setScene(nodes as never, rootNodeIds as never, { collections, materials } as never)
    setOpen(true)
    return () => {
      setOpen(false)
      useScene.getState().unloadScene()
      release()
      giveBack()
    }
  }, [scene])

  useEffect(() => {
    if (open) useViewer.setState({ daylightSite: site })
    if (open && !playing) useViewer.setState({ timeOfDayMinutes: minutes })
    activity.current += 1
    setAsleep(false)
  }, [open, playing, minutes, site])

  // En pantallas angostas, de más lejos: si no, la casa no entra de ancho.
  const framed = (from: View): View => settle(fitWidth(from, aspect.current), house)
  const framedRef = useRef(framed)
  framedRef.current = framed

  // Cada vez que termina la película, la persona recibe la casa como quedó en el último cuadro.
  useEffect(() => {
    if (!open) return
    goal.current = framedRef.current(view)
    showRoof(playing || !view.roofless)
    activity.current += 1
    setAsleep(false)
  }, [open, playing, view])

  useEffect(() => {
    const element = frame.current
    if (!element) return
    const measure = () => {
      const { clientWidth: width, clientHeight: height } = element
      if (!width || !height) return
      const turned = aspect.current >= 1 !== width / height >= 1
      aspect.current = width / height
      photoLens.current = lensOf(photo, width, height)
      lens.current = lensOf(photo, width, height, cover)
      if (turned) goal.current = framedRef.current(latest.current.view)
      activity.current += 1
      setAsleep(false)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [photo, cover])

  // El teléfono puede quitarle la placa de video a la página: el lienzo queda negro y no vuelve solo.
  useEffect(() => {
    const element = frame.current
    if (!element) return
    const lost = () => {
      because('el navegador le quitó la placa de video')
      latest.current.onFail()
    }
    element.addEventListener('webglcontextlost', lost, true)
    return () => element.removeEventListener('webglcontextlost', lost, true)
  }, [])

  useEffect(() => {
    const element = frame.current
    if (!element) return
    const fingers = new Map<number, PointerEvent>()

    const down = (event: PointerEvent) => {
      if (event.button !== 0 || latest.current.playing) return
      fingers.set(event.pointerId, event)
      if (event.pointerType === 'mouse') element.setPointerCapture(event.pointerId)
    }
    const drag = (event: PointerEvent) => {
      const before = fingers.get(event.pointerId)
      if (!before) return
      const spread = distanceBetween([...fingers.values()])
      fingers.set(event.pointerId, event)
      const dx = (event.clientX - before.clientX) / PIXELS_PER_TURN.across
      // Con el dedo, para arriba y para abajo se recorre la página: solo gira de costado.
      const dy = event.pointerType === 'touch' ? 0 : (event.clientY - before.clientY) / PIXELS_PER_TURN.up
      if (!dx && !dy) return
      if (fingers.size > 1) {
        const now = distanceBetween([...fingers.values()])
        if (spread && now) moveRef.current((from) => zoom(from, spread / now))
        return
      }
      moveRef.current((from) => turn(from, dx, dy, latest.current.house))
    }
    const up = (event: PointerEvent) => void fingers.delete(event.pointerId)
    // La rueda recorre la página. Solo acerca con Ctrl, que es lo que manda el pellizco del panel táctil.
    const wheel = (event: WheelEvent) => {
      if (!event.ctrlKey || latest.current.playing) return
      event.preventDefault()
      moveRef.current((from) => zoom(from, Math.exp(event.deltaY * 0.01)))
    }

    element.addEventListener('pointerdown', down)
    element.addEventListener('pointermove', drag)
    element.addEventListener('pointerup', up)
    element.addEventListener('pointercancel', up)
    element.addEventListener('lostpointercapture', up)
    element.addEventListener('wheel', wheel, { passive: false })
    return () => {
      element.removeEventListener('pointerdown', down)
      element.removeEventListener('pointermove', drag)
      element.removeEventListener('pointerup', up)
      element.removeEventListener('pointercancel', up)
      element.removeEventListener('lostpointercapture', up)
      element.removeEventListener('wheel', wheel)
    }
  }, [])

  const showReady = (ready: boolean) => {
    if (!ready) return
    // Sin placa de video, Pascal cambia el lienzo por un cartel en inglés y también avisa que está listo.
    if (frame.current?.querySelector('canvas')) built.current = true
    else {
      because('no hay lienzo')
      props.onFail()
    }
  }

  return (
    <div
      ref={frame}
      className={`size-full select-none ${playing ? '' : 'cursor-grab touch-pan-y active:cursor-grabbing'}`}
    >
      <div aria-hidden className="pointer-events-none size-full">
        {open ? (
          <Viewer
            renderContext="viewer"
            selectionManager="custom"
            renderPaused={asleep || !visible}
            maxFps={60}
            sceneReadyKey={0}
            sceneReadyMaxWaitMs={MAX_WAIT_MS}
            onSceneReadyChange={showReady}
            onRenderError={(error: unknown) => {
              because('falló al dibujar', error)
              latest.current.onFail()
            }}
          >
            <Rig
              take={take}
              playing={playing}
              rehearsal={rehearsal}
              built={built}
              goal={goal}
              lens={lens}
              photoLens={photoLens}
              activity={activity}
              still={still}
              onReady={() => latest.current.onReady()}
              onLost={(reason) => {
                because(reason)
                latest.current.onFail()
              }}
              onSettled={() => setAsleep(true)}
            />
          </Viewer>
        ) : null}
      </div>
    </div>
  )
}
