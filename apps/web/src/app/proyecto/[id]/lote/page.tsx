import { StepShell } from '@/components/step-shell'
import { loadProjectOr404 } from '@/server/load-project'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Mi lote' }

export default async function LotPage({ params }: PageProps<'/proyecto/[id]/lote'>) {
  const scene = await loadProjectOr404((await params).id)
  return (
    <StepShell
      projectId={scene.id}
      name={scene.name}
      step="lote"
      title="Tu lote"
      milestone="Llega en el hito M1"
      learn={{
        title: '¿Qué es el frente del lote?',
        body: 'Es el lado que da a la calle. Saber hacia dónde mira define de qué lado entra el sol y dónde conviene poner los ambientes de día.',
      }}
    >
      Ubicación, frente y fondo, hacia dónde mira el frente (con la brújula del teléfono), el desnivel del
      terreno y lo que ya está construido: desde una foto del plano o a mano.
    </StepShell>
  )
}
