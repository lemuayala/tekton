import 'server-only'
import { notFound } from 'next/navigation'
import { createSceneService } from './scene-service'
import { sceneStore } from './scene-store'

/** Carga el proyecto o responde 404. */
export async function loadProjectOr404(id: string) {
  const scene = await createSceneService(sceneStore()).load(id)
  if (!scene) notFound()
  return scene
}
