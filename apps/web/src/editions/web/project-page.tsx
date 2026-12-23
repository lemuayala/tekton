import type { StepId } from '@/lib/steps'
import { BrowserWorkspace } from './browser-workspace'

export default function ProjectPage({ id, initialStep }: { id: string; initialStep: StepId }) {
  return <BrowserWorkspace projectId={id} initialStep={initialStep} />
}
