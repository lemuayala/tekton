import { Home } from '@/components/home'
import { BrowserProjects } from './browser-projects'

export default function HomePage() {
  return (
    <Home intro="Cargá tu lote y lo que ya está construido, mirá el sol de cada época del año, diseñá tu casa y llevale a tu arquitecto una maqueta que pueda abrir y corregir.">
      <BrowserProjects />
    </Home>
  )
}
