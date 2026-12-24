import { renderPlugin } from '@pascal-app/nodes/render'
import { configureViewer } from '@pascal-app/viewer'
import { editorWasOpened, registerNodes } from '../nodes'
import { Showcase } from './showcase'

export type { Cover, Footprint, Lens, PhotoLens, Point, Sheet, Stage, Take, View } from './camera'
export type { ShowcaseControls, ShowcaseScene } from './showcase'
export type ShowcaseComponent = typeof Showcase

/** El editor puede terminar un guardado hasta un segundo después de cerrarse, y guarda lo que haya en la escena. */
const LAST_SAVE_MS = 3000

/** La casa en vivo, sin el editor: pesa mucho menos y por eso no pasa por `index.ts`. */
export async function loadShowcase(): Promise<ShowcaseComponent> {
  if (editorWasOpened()) await new Promise((resolve) => setTimeout(resolve, LAST_SAVE_MS))
  configureViewer({ iconsBaseUrl: '/icons', decoders: { basisPath: '/texturas/' } })
  registerNodes('view', renderPlugin.nodes)
  return Showcase
}
