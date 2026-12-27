'use client'

import { pendingSceneBuildCount, useViewer } from '@pascal-app/viewer'
import { useFrame, useThree } from '@react-three/fiber'
import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { isTouch } from './borrow-viewer'
import { cameraPosition, type Lens, nearestYaw, type Take, type View, widen } from './camera'
import { isDrawn } from './drawn'
import { createStage } from './stage'

/** Cuadros que tarda la luz en acomodarse a la hora (Pascal imita al ojo) después del último cambio. */
const FRAMES_TO_SETTLE = 90
const SECONDS_TO_SETTLE = 4
const SPEED = 5
/** Más apurada para volver a la película cuando la persona ya sigue bajando o subiendo. */
const CATCH_UP_SPEED = 8
/** Cada cuántos minutos se vuelve a calcular el cielo: menos no se nota y cuesta. */
const SKY_STEP = 3
/** Cuadros que se dibuja cada toma del ensayo, y cuánto se espera a que Pascal junte las paredes antes de moverlas. */
const REHEARSAL_FRAMES = 2
const REHEARSAL_WAIT_S = 0.6
/** Pascal dibuja en el teléfono a un punto por píxel, que en esas pantallas se ve borroso. */
const TOUCH_SHARPNESS = 1.5
const SEATED = { door: 0, roof: 0, empty: 0 }

/** Lo que se usa de la cámara de Three.js. */
interface Camera {
  fov: number
  position: { set: (x: number, y: number, z: number) => void }
  lookAt: (x: number, y: number, z: number) => void
  rotateX: (angle: number) => void
  updateProjectionMatrix: () => void
}

/** Lo que se usa de quien dibuja. `lost` es una promesa que se cumple cuando se pierde la placa, con WebGPU. */
interface Renderer {
  domElement: HTMLCanvasElement
  backend?: { device?: { lost?: Promise<unknown> } }
}

interface RigProps {
  /** El cuadro de la película en el que está la página, o el último si la persona ya mueve la casa. */
  take: RefObject<Take>
  /** Manda la película; si no, la persona, con `goal` y `lens`. */
  playing: boolean
  /** Tomas que se dibujan escondidas antes de mostrar la casa: así nada se traba la primera vez que aparece. */
  rehearsal: readonly Take[]
  /** Pascal terminó de armar la escena. */
  built: RefObject<boolean>
  goal: RefObject<View>
  lens: RefObject<Lens>
  /** El lente de la foto, para arrancar calzado sobre ella. */
  photoLens: RefObject<Lens>
  /** Sube cada vez que algo cambia: despierta al dibujo. */
  activity: RefObject<number>
  still: boolean
  onReady: () => void
  /** La placa de video dejó de atender a la página, o no dibujó la casa. */
  onLost: () => void
  onSettled: () => void
}

const near = (a: View, b: View) =>
  Math.abs(a.yaw - b.yaw) < 0.004 &&
  Math.abs(a.pitch - b.pitch) < 0.004 &&
  Math.abs(a.distance - b.distance) < 0.03 &&
  a.pivot.every((value, i) => Math.abs(value - (b.pivot[i] ?? 0)) < 0.03)

/** Lleva la cámara por la película o hacia donde la mueve la persona, y avisa cuando ya no queda nada por moverse. */
export function Rig(props: RigProps) {
  const {
    take,
    playing,
    rehearsal,
    built,
    goal,
    lens,
    photoLens,
    activity,
    still,
    onReady,
    onLost,
    onSettled,
  } = props
  const camera = useThree((state) => state.camera) as unknown as Camera
  const gl = useThree((state) => state.gl) as unknown as Renderer
  const setDpr = useThree((state) => state.setDpr)
  const set = useThree((state) => state.set)
  const [stage] = useState(createStage)
  const now = useRef<View>(take.current.view)
  const tilt = useRef<number | null>(null)
  /** La cámara ya está sobre la película: la sigue sin demora. */
  const onTrack = useRef(true)
  const rehearsed = useRef({ seconds: 0, frames: 0, done: false, empty: false })
  const seen = useRef({ activity: -1, frames: 0, seconds: 0 })

  // Pascal vuelve a pedir su nitidez cada vez que se actualiza: se fija la nuestra y se deja de atender.
  // biome-ignore lint/correctness/useExhaustiveDependencies: una sola vez, porque después `setDpr` ya no hace nada.
  useLayoutEffect(() => {
    if (!isTouch()) return
    setDpr(Math.min(window.devicePixelRatio, TOUCH_SHARPNESS))
    set({ setDpr: () => {} })
  }, [])

  // biome-ignore lint/correctness/useExhaustiveDependencies: una vez por placa; `onLost` siempre hace lo mismo.
  useEffect(() => {
    let mounted = true
    gl.backend?.device?.lost?.then(() => {
      if (mounted) onLost()
    })
    return () => {
      mounted = false
    }
  }, [gl])

  const aim = (view: View, angle: number, fov: number) => {
    now.current = view
    tilt.current = angle
    camera.position.set(...cameraPosition(view))
    camera.lookAt(...view.pivot)
    camera.rotateX(angle)
    if (Math.abs(camera.fov - fov) > 1e-3) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
  }

  const film = ({ view, photo, wide, minutes, stage: pieces }: Take, exact: boolean) => {
    const { fov, tilt: photoTilt } = photoLens.current
    if (exact) aim(view, photo * photoTilt, widen(fov, wide))
    stage(pieces)
    const sky = (Math.round(minutes / SKY_STEP) * SKY_STEP) % 1440
    if (useViewer.getState().timeOfDayMinutes !== sky) useViewer.setState({ timeOfDayMinutes: sky })
  }

  useFrame((_, delta) => {
    const practice = rehearsed.current
    if (!practice.done) {
      const shot = rehearsal[Math.floor(practice.frames / REHEARSAL_FRAMES)]
      if (built.current && practice.seconds < REHEARSAL_WAIT_S) practice.seconds += delta
      else if (built.current && shot) practice.frames += 1
      else if (built.current) {
        practice.done = true
        if (practice.empty) onLost()
        else onReady()
      }
      film(built.current && practice.frames > 0 && shot ? shot : { ...take.current, stage: SEATED }, true)
      return
    }

    const from = now.current
    const to = playing ? take.current.view : goal.current
    const yaw = nearestYaw(from.yaw, to.yaw)
    const aimed = { ...to, yaw }
    if (!playing) onTrack.current = false
    else if (still || near(from, aimed)) onTrack.current = true

    const speed = playing ? CATCH_UP_SPEED : SPEED
    const step = still || onTrack.current ? 1 : 1 - Math.exp(-speed * Math.min(delta, 0.1))
    const ease = (a: number, b: number) => (Math.abs(b - a) < 1e-4 ? b : a + (b - a) * step)
    const next: View = {
      ...to,
      pivot: [
        ease(from.pivot[0], to.pivot[0]),
        ease(from.pivot[1], to.pivot[1]),
        ease(from.pivot[2], to.pivot[2]),
      ],
      yaw: ease(from.yaw, yaw),
      pitch: ease(from.pitch, to.pitch),
      distance: ease(from.distance, to.distance),
    }
    const wanted = playing ? take.current.photo * photoLens.current.tilt : lens.current.tilt
    const angle = ease(tilt.current ?? wanted, wanted)
    aim(next, angle, playing ? widen(photoLens.current.fov, take.current.wide) : lens.current.fov)
    if (playing) film(take.current, false)
    else stage(SEATED)

    const watch = seen.current
    const arrived =
      next.yaw === yaw && next.distance === to.distance && next.pitch === to.pitch && angle === wanted
    if (watch.activity !== activity.current || !arrived || pendingSceneBuildCount() > 0) {
      seen.current = { activity: activity.current, frames: 0, seconds: 0 }
      return
    }
    watch.frames += 1
    watch.seconds += delta
    if (watch.frames >= FRAMES_TO_SETTLE && watch.seconds >= SECONDS_TO_SETTLE) onSettled()
  }, -3)

  // Después de dibujar la última toma del ensayo, que es la casa desde el jardín, y antes de mostrar nada.
  useFrame(() => {
    const practice = rehearsed.current
    if (practice.done || practice.frames < rehearsal.length * REHEARSAL_FRAMES) return
    practice.empty = !isDrawn(gl.domElement)
    if (practice.empty) console.warn('[tekton] El navegador dibujó el cielo pero no la casa')
  }, 10)

  return null
}
