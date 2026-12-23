import { connection } from 'next/server'
import type { StepId } from '@/lib/steps'
import { loadProjectOr404 } from '@/server/load-project'
import { LocalWorkspace } from './local-workspace'

export default async function ProjectPage({ id, initialStep }: { id: string; initialStep: StepId }) {
  await connection()
  const { name } = await loadProjectOr404(id)
  return (
    <>
      <title>{`${name} · Tekton`}</title>
      <LocalWorkspace projectId={id} name={name} initialStep={initialStep} />
    </>
  )
}
