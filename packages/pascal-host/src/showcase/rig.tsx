'use client'

import { pendingSceneBuildCount } from '@pascal-app/viewer'
import { useFrame, useThree } from '@react-three/fiber'
import { type RefObject, useRef } from 'react'
import { cameraPosition, type Lens, nearestYaw, type View } from './camera'

/** Cuadros que tarda la luz en acomodarse a la hora (Pascal imita al ojo) después del último cambio. */
const FRAMES_TO_SETTLE = 90
const SECONDS_TO_SETTLE = 4
const SPEED = 5

/** Lo que se usa de la cámara de Three.js. */
interface Camera {
  fov: number
  position: { set: (x: number, y: number, z: number) => void }
  lookAt: (x: number, y: number, z: number) => void
  rotateX: (angle: number) => void
  updateProjectionMatrix: () => void
}

interface RigProps {
  /** Dónde arranca: la cámara de la foto. */
  start: View
  goal: RefObject<View>
  lens: RefObject<Lens>
  /** El lente de la foto, para arrancar calzado sobre ella. */
  photoLens: RefObject<Lens>
  /** Sube cada vez que algo cambia: despierta al dibujo. */
  activity: RefObject<number>
  still: boolean
  onSettled: () => void
}

/** Lleva la cámara hacia `goal` con suavidad y avisa cuando ya no queda nada por moverse. */
export function Rig({ start, goal, lens, photoLens, activity, still, onSettled }: RigProps) {
  const camera = useThree((state) => state.camera) as unknown as Camera
  const now = useRef<View>(start)
  const tilt = useRef<number | null>(null)
  const seen = useRef({ activity: -1, frames: 0, seconds: 0 })

  useFrame((_, delta) => {
    const from = now.current
    const to = goal.current
    const yaw = nearestYaw(from.yaw, to.yaw)
    const step = still ? 1 : 1 - Math.exp(-SPEED * Math.min(delta, 0.1))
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
    now.current = next
    tilt.current = ease(tilt.current ?? photoLens.current.tilt, lens.current.tilt)

    camera.position.set(...cameraPosition(next))
    camera.lookAt(...next.pivot)
    camera.rotateX(tilt.current)
    if (camera.fov !== lens.current.fov) {
      camera.fov = lens.current.fov
      camera.updateProjectionMatrix()
    }

    const watch = seen.current
    const arrived =
      next.yaw === yaw &&
      next.distance === to.distance &&
      next.pitch === to.pitch &&
      tilt.current === lens.current.tilt
    if (watch.activity !== activity.current || !arrived || pendingSceneBuildCount() > 0) {
      seen.current = { activity: activity.current, frames: 0, seconds: 0 }
      return
    }
    watch.frames += 1
    watch.seconds += delta
    if (watch.frames >= FRAMES_TO_SETTLE && watch.seconds >= SECONDS_TO_SETTLE) onSettled()
  }, -3)

  return null
}
