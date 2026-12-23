import ProjectPage from '@edition/project-page'
import { parseStep } from '@/lib/steps'

export default async function Page({ params, searchParams }: PageProps<'/proyecto/[id]'>) {
  const [{ id }, { paso }] = await Promise.all([params, searchParams])
  return <ProjectPage id={id} initialStep={parseStep(paso)} />
}
