import { parseStep } from '@/lib/steps'
import { loadProjectOr404 } from '@/server/load-project'
import { DesignWorkspace } from './design-workspace'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: PageProps<'/proyecto/[id]'>) {
  return { title: (await loadProjectOr404((await params).id)).name }
}

export default async function ProjectPage({ params, searchParams }: PageProps<'/proyecto/[id]'>) {
  const scene = await loadProjectOr404((await params).id)
  const { paso } = await searchParams
  return (
    <DesignWorkspace
      projectId={scene.id}
      name={scene.name}
      initialVersion={scene.version}
      initialStep={parseStep(paso)}
    />
  )
}
