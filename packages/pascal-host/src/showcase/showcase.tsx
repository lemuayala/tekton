'use client'

import { acquireSceneReadOnlyLease, useScene } from '@pascal-app/core'
import { useViewer, Viewer } from '@pascal-app/viewer'
import { type Ref, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { borrowViewer, showRoof } from './borrow-viewer'
import {
  type Cover,
  type Footprint,
  fitWidth,
  type Lens,
  lensOf,
  type PhotoLens,
  settle,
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
}

interface ShowcaseProps {
  scene: ShowcaseScene
  house: Footprint
  /** La cámara de la foto que se ve mientras carga, y su lente. */
  start: View
  photo: PhotoLens
  view: View
  /** Lo que tapan los mandos mientras se recorre la casa; null si la casa sigue en el lugar de la foto. */
  cover: Cover | null
  /** Hora solar del lugar, en minutos desde la medianoche. */
  minutes: number
  site: { lat: number; lng: number; northRotation: number }
  /** Fuera de la pantalla no se dibuja. */
  visible: boolean
  /** Sin movimientos de cámara, para quien pidió menos movimiento. */
  still: boolean
  controls?: Ref<ShowcaseControls>
  onReady: () => void
  onFail: () => void
  /** La persona empezó a mover la casa. */
  onGrab: () => void
}

const MAX_WAIT_MS = 25_000
/** Un arrastre de este ancho da la vuelta entera. Para arriba y para abajo es más lento: el recorrido es corto. */
const PIXELS_PER_TURN = { across: 1500, up: 2600 }

const distanceBetween = ([a, b]: PointerEvent[]) =>
  a && b ? Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) : 0

/** Una casa terminada, dibujada en vivo por el motor de Pascal: se gira y se acerca, pero no se edita. */
export function Showcase(props: ShowcaseProps) {
  const { scene, house, start, photo, view, cover, minutes, site, visible, still, controls } = props
  const frame = useRef<HTMLDivElement>(null)
  const goal = useRef<View>(start)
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
    if (open) useViewer.setState({ timeOfDayMinutes: minutes, daylightSite: site })
    activity.current += 1
    setAsleep(false)
  }, [open, minutes, site])

  // En pantallas angostas la foto muestra un pedazo de la casa: para recorrerla, la cámara se aleja hasta que entra.
  const touring = cover !== null
  const framed = (from: View): View => settle(touring ? fitWidth(from, aspect.current) : from, house)
  const framedRef = useRef(framed)
  framedRef.current = framed

  useEffect(() => {
    if (!open) return
    goal.current = framedRef.current(view)
    showRoof(!view.roofless)
    activity.current += 1
    setAsleep(false)
  }, [open, view])

  // Empezar a recorrer no cambia el giro que la persona ya le dio.
  useEffect(() => {
    if (!touring || aspect.current >= 1) return
    const { pitch, distance } = framedRef.current(latest.current.view)
    goal.current = { ...goal.current, pitch, distance }
  }, [touring])

  useEffect(() => {
    const element = frame.current
    if (!element) return
    const measure = () => {
      const { clientWidth: width, clientHeight: height } = element
      if (!width || !height) return
      const turned = aspect.current >= 1 !== width / height >= 1
      aspect.current = width / height
      photoLens.current = lensOf(photo, width, height)
      lens.current = cover ? lensOf(photo, width, height, cover) : photoLens.current
      if (turned) goal.current = framedRef.current(latest.current.view)
      activity.current += 1
      setAsleep(false)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [photo, cover])

  useEffect(() => {
    const element = frame.current
    if (!element) return
    const fingers = new Map<number, PointerEvent>()

    const down = (event: PointerEvent) => {
      if (event.button !== 0) return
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
      latest.current.onGrab()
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
      if (!event.ctrlKey) return
      event.preventDefault()
      latest.current.onGrab()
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
    if (frame.current?.querySelector('canvas')) props.onReady()
    else props.onFail()
  }

  return (
    <div ref={frame} className="size-full cursor-grab touch-pan-y select-none active:cursor-grabbing">
      <div aria-hidden className="pointer-events-none size-full">
        {open ? (
          <Viewer
            renderContext="viewer"
            selectionManager="custom"
            renderPaused={asleep || !visible}
            sceneReadyKey={0}
            sceneReadyMaxWaitMs={MAX_WAIT_MS}
            onSceneReadyChange={showReady}
            onRenderError={props.onFail}
          >
            <Rig
              start={start}
              goal={goal}
              lens={lens}
              photoLens={photoLens}
              activity={activity}
              still={still}
              onSettled={() => setAsleep(true)}
            />
          </Viewer>
        ) : null}
      </div>
    </div>
  )
}
