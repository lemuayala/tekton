import { Button, GlassPanel, LearnCard } from '@tekton/ui'
import Link from 'next/link'
import { createSceneService } from '@/server/scene-service'
import { sceneStore } from '@/server/scene-store'
import { createProject } from './actions'

export const dynamic = 'force-dynamic'

const dateFormat = new Intl.DateTimeFormat('es-AR', { dateStyle: 'medium' })

export default async function HomePage() {
  const projects = await createSceneService(sceneStore()).list()

  return (
    <main className="relative min-h-dvh overflow-hidden">
      <div
        aria-hidden
        className="absolute inset-0 bg-[linear-gradient(180deg,#0B1426_0%,#1E2A4A_45%,#7A3E2E_78%,#C2643C_100%)]"
      />
      <svg
        aria-hidden
        viewBox="0 0 1440 400"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-0 h-[45%] w-full"
      >
        <path
          d="M0 210 L160 120 L300 170 L460 80 L620 160 L780 100 L960 180 L1120 110 L1280 170 L1440 120 L1440 400 L0 400 Z"
          fill="#262A40"
        />
        <path
          d="M0 290 L180 220 L340 260 L520 200 L700 255 L880 210 L1060 265 L1240 215 L1440 250 L1440 400 L0 400 Z"
          fill="#191A29"
        />
        <rect y="330" width="1440" height="70" fill="#0F0D0C" />
      </svg>

      <div className="relative mx-auto flex max-w-5xl flex-col gap-6 px-4 py-10 md:py-16">
        <header className="flex flex-col gap-3">
          <span className="text-sm font-semibold tracking-wide text-tk-link">
            TEKTON · τέκτων, el que construye
          </span>
          <h1 className="max-w-2xl text-4xl font-semibold tracking-tight md:text-5xl">
            Diseñá tu casa en tu propio terreno
          </h1>
          <p className="max-w-xl text-tk-text-2">
            Cargá tu lote y lo que ya está construido, mirá el sol de cada época del año, diseñá con ayuda de
            Claude y llevale a tu arquitecto una maqueta que pueda abrir y corregir.
          </p>
        </header>

        <div className="grid gap-5 md:grid-cols-[1.2fr_1fr]">
          <GlassPanel as="section" aria-labelledby="proyectos" className="flex flex-col gap-4">
            <h2 id="proyectos" className="text-lg font-semibold">
              Tus proyectos
            </h2>
            {projects.length === 0 ? (
              <p className="text-sm text-tk-dim">Todavía no hay proyectos. Empezá uno abajo.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-white/10 rounded-2xl border border-white/10 bg-tk-inset">
                {projects.map((p) => (
                  <li key={p.id}>
                    <Link
                      href={`/proyecto/${p.id}`}
                      className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-white/5"
                    >
                      <span className="font-medium">{p.name}</span>
                      <span className="font-mono text-xs text-tk-dim">
                        {dateFormat.format(new Date(p.updatedAt))}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <form action={createProject} className="flex flex-wrap gap-2">
              <label htmlFor="name" className="sr-only">
                Nombre del proyecto
              </label>
              <input
                id="name"
                name="name"
                placeholder="Mi casa"
                maxLength={120}
                className="h-12 min-w-0 flex-1 rounded-full border border-white/15 bg-white/5 px-5 text-tk-text placeholder:text-tk-dim focus:outline-2 focus:outline-tk-link"
              />
              <Button type="submit" size="lg">
                Empezar un proyecto
              </Button>
            </form>
          </GlassPanel>

          <div className="flex flex-col gap-4">
            <LearnCard title="¿Por qué empezar por el terreno?">
              La orientación del lote decide dónde da el sol en invierno, de dónde viene el viento y qué vista
              tenés. Una casa bien orientada gasta menos en calefacción y es más luminosa.
            </LearnCard>
            <GlassPanel preset="liquid" padding="sm" className="text-sm text-tk-text-2">
              Proyecto personal y sin fines de lucro, de código abierto (MIT). El motor 3D es{' '}
              <a className="text-tk-link" href="https://github.com/pascalorg/editor">
                Pascal Editor
              </a>
              .
            </GlassPanel>
          </div>
        </div>
      </div>
    </main>
  )
}
