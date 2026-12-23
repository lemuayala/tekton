import { StepShell } from '@/components/step-shell'
import { loadProjectOr404 } from '@/server/load-project'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Llevar al arquitecto' }

export default async function ExportPage({ params }: PageProps<'/proyecto/[id]/llevar'>) {
  const scene = await loadProjectOr404((await params).id)
  return (
    <StepShell
      projectId={scene.id}
      name={scene.name}
      step="llevar"
      title="Llevar al arquitecto"
      milestone="Llega en el hito M6"
      learn={{
        title: '¿Qué es un archivo IFC?',
        body: 'El formato abierto de los programas de arquitectura. Guarda muros, aberturas y ambientes como objetos: tu arquitecto los edita en vez de redibujarlos.',
      }}
    >
      Una carpeta para tu profesional: planta con fases y medidas en PDF, vistas 3D, estudio de sol por
      ambiente, modelo GLB y el proyecto editable.
    </StepShell>
  )
}
