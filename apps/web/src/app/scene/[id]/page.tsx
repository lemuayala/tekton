import { redirect } from 'next/navigation'

/** Pascal le da a la IA enlaces /scene/<id>: llevan al proyecto de Tekton. */
export default async function SceneRedirect({ params }: PageProps<'/scene/[id]'>) {
  redirect(`/proyecto/${(await params).id}`)
}
