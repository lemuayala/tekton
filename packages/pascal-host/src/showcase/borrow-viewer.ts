import { useScene } from '@pascal-app/core'
import { useViewer } from '@pascal-app/viewer'

const NOWHERE = { getItem: () => null, setItem: () => {}, removeItem: () => {} }

export const isTouch = (): boolean => window.matchMedia('(pointer: coarse)').matches

/** En un teléfono, la calidad que menos memoria pide: la diferencia casi no se ve y el dibujo va más suelto. */
const LIGHT = { renderQuality: 'low', renderQualityChoice: 'low' } as const

/**
 * Hace que Pascal dibuje con WebGL en los teléfonos y donde no hay WebGPU, por dos motivos:
 * - En el iPhone, dibujar seguido con WebGPU junta memoria hasta que el teléfono cierra la página (bugs.webkit.org 302711
 *   y 303203), y desde la página no hay cómo saberlo.
 * - Si `gpu` no está en `navigator`, Pascal dibuja la casa y después el cielo encima: se ve solo cielo. Con `gpu` vacío usa
 *   WebGL igual, por el camino que sí la muestra.
 */
function preferWebGl(): () => void {
  Object.defineProperty(navigator, 'gpu', { value: undefined, configurable: true })
  return () => void Reflect.deleteProperty(navigator, 'gpu')
}

/**
 * El visor de Pascal es uno solo por página y recuerda sus preferencias en el navegador. La portada lo pide prestado
 * con su propia vista y al irse lo deja como estaba: quien ya usa el editor no encuentra nada cambiado.
 */
export function borrowViewer(): () => void {
  const before = useViewer.getState()
  const { storage } = useViewer.persist.getOptions()
  const light = isTouch()
  const giveWebGpuBack = light || !('gpu' in navigator) ? preferWebGl() : undefined
  useViewer.persist.setOptions({ storage: NOWHERE })
  useViewer.setState({
    projectId: null,
    selection: { buildingId: null, levelId: null, zoneId: null, selectedIds: [] },
    cameraMode: 'perspective',
    levelMode: 'stacked',
    wallMode: 'up',
    textures: true,
    weather: 'fair',
    skyLive: false,
    ...(light ? LIGHT : {}),
    showGrid: false,
    showZones: false,
    showMeasurements: false,
    showGuides: false,
    showScans: false,
  })
  return () => {
    giveWebGpuBack?.()
    useViewer.setState(before)
    if (storage) useViewer.persist.setOptions({ storage })
  }
}

/** Esconde lo que está arriba de la planta baja, o lo vuelve a mostrar. */
export function showRoof(shown: boolean): void {
  const levels = Object.values(useScene.getState().nodes).filter((node) => node.type === 'level')
  const ground = levels.reduce<(typeof levels)[number] | undefined>(
    (lowest, level) => (lowest && lowest.level <= level.level ? lowest : level),
    undefined,
  )
  const { selection } = useViewer.getState()
  useViewer.setState({
    hideLevelsAboveSelection: !shown,
    selection: { ...selection, levelId: shown ? null : (ground?.id ?? null) },
  })
}
