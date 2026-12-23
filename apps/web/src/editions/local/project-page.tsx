import type { Metadata } from 'next'
import { connection } from 'next/server'
import type { StepId } from '@/lib/steps'
import { loadProjectOr404 } from '@/server/load-project'
import { LocalWorkspace } from './local-workspace'

export async function projectMetadata(id: string): Promise<Metadata> {
  await connection()
  return { title: (await loadProjectOr404(id)).name }
}

export default async function ProjectPage({ id, initialStep }: { id: string; initialStep: StepId }) {
  await connection()
  const { name } = await loadProjectOr404(id)
  return <LocalWorkspace projectId={id} name={name} initialStep={initialStep} />
}
