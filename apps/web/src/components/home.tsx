import { GlassPanel, LearnCard } from '@tekton/ui'
import type { ReactNode } from 'react'

/** La portada, igual en las dos ediciones: cambia de dónde salen los proyectos (`children`). */
export function Home({ intro, children }: { intro: string; children: ReactNode }) {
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
          <p className="max-w-xl text-tk-text-2">{intro}</p>
        </header>

        <div className="grid gap-5 md:grid-cols-[1.2fr_1fr]">
          {children}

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
