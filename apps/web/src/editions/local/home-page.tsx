import type { Metadata } from 'next'
import { connection } from 'next/server'
import { Home } from '@/components/home'
import { OpenCopyLocally } from '@/components/open-copy'
import { ProjectsPanel } from '@/components/projects-panel'
import { createSceneService } from '@/server/scene-service'
import { sceneStore } from '@/server/scene-store'
import { createProject } from './actions'

/** Los de toda la app: acá no hay nada que compartir. */
export const metadata: Metadata = {}

export default async function HomePage() {
  // Se arma en cada visita: los proyectos cambian.
  await connection()
  const projects = await createSceneService(sceneStore()).list()
  return (
    <Home intro="Cargá tu lote y lo que ya está construido, mirá el sol de cada época del año, diseñá con ayuda de Claude y llevale a tu arquitecto una maqueta que pueda abrir y corregir.">
      <ProjectsPanel projects={projects} create={createProject} footer={<OpenCopyLocally />} />
    </Home>
  )
}
