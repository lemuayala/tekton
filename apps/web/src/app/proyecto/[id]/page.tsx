import { notFound } from 'next/navigation'
import { createSceneService } from '@/server/scene-service'
import { sceneStore } from '@/server/scene-store'
import { DesignWorkspace } from './design-workspace'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: PageProps<'/proyecto/[id]'>) {
  const { id } = await params
  const scene = await createSceneService(sceneStore()).load(id)
  return { title: scene ? `Diseñar · ${scene.name}` : 'Proyecto' }
}

export default async function DesignPage({ params }: PageProps<'/proyecto/[id]'>) {
  const { id } = await params
  const scene = await createSceneService(sceneStore()).load(id)
  if (!scene) notFound()
  return <DesignWorkspace projectId={scene.id} name={scene.name} initialVersion={scene.version} />
}
