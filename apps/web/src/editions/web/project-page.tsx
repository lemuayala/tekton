import type { Metadata } from 'next'
import type { StepId } from '@/lib/steps'
import { BrowserWorkspace } from './browser-workspace'

/** El servidor no conoce la casa: el nombre lo pone `BrowserWorkspace` al abrirla. */
export async function projectMetadata(_id: string): Promise<Metadata> {
  return {}
}

export default function ProjectPage({ id, initialStep }: { id: string; initialStep: StepId }) {
  return <BrowserWorkspace projectId={id} initialStep={initialStep} />
}
