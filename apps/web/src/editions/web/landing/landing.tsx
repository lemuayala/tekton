import { cn } from '@tekton/ui'
import type { CSSProperties, ReactNode } from 'react'
import { APP_SHOT, QUESTIONS, REPOSITORY, STATEMENT, WIDTH } from './content'
import { FilmHero } from './film/film'
import { Header } from './header'
import styles from './motion.module.css'
import { Reveal, Words } from './reveal'
import { Screenshot } from './screenshot'
import { Steps } from './steps'

const TITLE = 'text-balance text-4xl font-semibold leading-[1.05] tracking-[-0.03em] md:text-6xl'

/** Portada de la edición web. `children` es el lugar donde se empieza o se retoma una casa. */
export function Landing({ children }: { children: ReactNode }) {
  return (
    // El `body` mide una pantalla: sin esta caja, la barra de arriba se despegaría al pasar la primera.
    <div>
      <Header />
      <main>
        <FilmHero />
        <Glimpse />
        <HowItWorks />
        <Start>{children}</Start>
        <Questions />
      </main>
      <Footer />
    </div>
  )
}

function Glimpse() {
  return (
    <section aria-label="Tekton por dentro" className="overflow-hidden pt-28 md:pt-44">
      <div className={cn(WIDTH, 'flex flex-col gap-16 md:gap-24')}>
        <Reveal>
          <p className="max-w-5xl text-pretty text-3xl font-semibold leading-[1.12] tracking-[-0.03em] md:text-6xl">
            <Words how="light" accentFrom={15}>
              {STATEMENT}
            </Words>
          </p>
        </Reveal>
        <Reveal>
          <Screenshot
            {...APP_SHOT}
            className={styles.stand}
            sizes="(min-width: 1280px) 1216px, (min-width: 768px) 100vw, 160vw"
          />
        </Reveal>
      </div>
    </section>
  )
}

function HowItWorks() {
  return (
    <section
      id="como-funciona"
      aria-labelledby="como-funciona-titulo"
      className="scroll-mt-16 pt-28 md:pt-44"
    >
      <Reveal className={WIDTH}>
        <h2 id="como-funciona-titulo" className={cn(TITLE, 'max-w-4xl')}>
          <Words accentFrom={6}>Del terreno vacío a una maqueta que tu arquitecto entiende</Words>
        </h2>
      </Reveal>
      <Steps />
    </section>
  )
}

function Start({ children }: { children: ReactNode }) {
  return (
    <section id="empezar" aria-labelledby="empezar-titulo" className="scroll-mt-16 border-y border-white/10">
      <Reveal className="relative overflow-hidden">
        <div
          aria-hidden
          className={cn(
            styles.dawn,
            'absolute inset-0 bg-[radial-gradient(90%_120%_at_50%_120%,rgb(194_100_60/0.6)_0%,rgb(122_62_46/0.38)_35%,transparent_75%)]',
          )}
        />
        <div
          className={cn(WIDTH, 'relative grid items-center gap-10 py-24 md:py-36 lg:grid-cols-2 lg:gap-16')}
        >
          <div className="flex flex-col gap-4">
            <h2 id="empezar-titulo" className={TITLE}>
              <Words>Ponele un nombre y empezá</Words>
            </h2>
            <p className="max-w-md text-pretty text-tk-text-2 md:text-lg">
              Lo primero que vas a cargar es el terreno. Se diseña más cómodo desde una computadora.
            </p>
          </div>
          {children}
        </div>
      </Reveal>
    </section>
  )
}

function Questions() {
  return (
    <section
      id="preguntas"
      aria-labelledby="preguntas-titulo"
      className={cn(WIDTH, 'grid scroll-mt-16 gap-10 py-24 md:py-32 lg:grid-cols-[1fr_2fr] lg:gap-14')}
    >
      <Reveal>
        <h2 id="preguntas-titulo" className={TITLE}>
          <Words>Preguntas</Words>
        </h2>
      </Reveal>
      <Reveal>
        <dl className="grid gap-x-12 gap-y-10 md:grid-cols-2">
          {QUESTIONS.map(({ question, answer }, i) => (
            <div
              key={question}
              className={cn(styles.rise, 'flex flex-col gap-2')}
              style={{ '--i': i } as CSSProperties}
            >
              <dt className="text-lg font-semibold">{question}</dt>
              <dd className="text-pretty text-tk-text-2">{answer}</dd>
            </div>
          ))}
        </dl>
      </Reveal>
    </section>
  )
}

function Footer() {
  const link = 'text-tk-link underline-offset-4 hover:underline'
  return (
    <footer className="border-t border-white/10">
      <div className={cn(WIDTH, 'flex flex-wrap justify-between gap-x-8 gap-y-3 py-8 text-sm text-tk-dim')}>
        <p>Tekton viene del griego τέκτων: el que construye.</p>
        <p>
          <a className={link} href={REPOSITORY}>
            Código abierto (MIT)
          </a>
          . El motor 3D es{' '}
          <a className={link} href="https://github.com/pascalorg/editor">
            Pascal Editor
          </a>
          .
        </p>
      </div>
    </footer>
  )
}
