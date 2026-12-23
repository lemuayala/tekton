import ProjectPage, { projectMetadata } from '@edition/project-page'
import { parseStep } from '@/lib/steps'

export const generateMetadata = async ({ params }: PageProps<'/proyecto/[id]'>) =>
  projectMetadata((await params).id)

export default async function Page({ params, searchParams }: PageProps<'/proyecto/[id]'>) {
  const [{ id }, { paso }] = await Promise.all([params, searchParams])
  return <ProjectPage id={id} initialStep={parseStep(paso)} />
}
