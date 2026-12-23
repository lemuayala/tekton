import { StepShell } from '@/components/step-shell'
import { loadProjectOr404 } from '@/server/load-project'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Sol y terreno' }

export default async function SunPage({ params }: PageProps<'/proyecto/[id]/sol'>) {
  const scene = await loadProjectOr404((await params).id)
  return (
    <StepShell
      projectId={scene.id}
      name={scene.name}
      step="sol"
      title="Sol y terreno"
      milestone="Llega en el hito M3"
      learn={{
        title: '¿Por qué importa el 21 de junio?',
        body: 'Es el día más corto del año en el hemisferio sur: el sol sube menos y las sombras son más largas. Si un ambiente recibe sol ese día, lo recibe todo el invierno.',
      }}
    >
      El cielo, el sol y las sombras de Pascal, más lo nuestro: elegir cualquier fecha (21 de junio, 21 de
      diciembre) y ver cuántas horas de sol directo recibe cada ambiente.
    </StepShell>
  )
}
