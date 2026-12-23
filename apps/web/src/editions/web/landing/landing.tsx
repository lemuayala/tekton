import { ButtonLink, cn } from '@tekton/ui'
import type { ReactNode } from 'react'
import { APP_SHOT, type Photo, QUESTIONS, REPOSITORY, type Shot, STEPS } from './content'
import hero from './images/hero.webp'
import heroSmall from './images/hero-1200.webp'
import heroPhone from './images/hero-celular.webp'
import heroPhoneSmall from './images/hero-celular-800.webp'
import styles from './landing.module.css'

const WIDTH = 'mx-auto w-full max-w-7xl px-5 md:px-8'
const TITLE = 'text-balance text-3xl font-semibold tracking-tight md:text-5xl'

const srcSet = (photo: Photo) => photo.map(({ src, width }) => `${src} ${width}w`).join(', ')

/** Portada de la edición web. `children` es el lugar donde se empieza o se retoma una casa. */
export function Landing({ children }: { children: ReactNode }) {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <section aria-label="Tekton por dentro" className={cn(WIDTH, 'relative z-10 -mt-16 md:-mt-24')}>
          <Screenshot {...APP_SHOT} sizes="(min-width: 1280px) 1216px, (min-width: 768px) 100vw, 160vw" />
        </section>
        <Steps />
        <Start>{children}</Start>
        <Questions />
      </main>
      <Footer />
    </>
  )
}

function Header() {
  const link = 'rounded-full px-3 py-2 text-sm text-tk-text-2 hover:text-tk-text focus-visible:outline-2'
  return (
    <header className="absolute inset-x-0 top-0 z-20">
      <div className={cn(WIDTH, 'flex items-center justify-between py-5')}>
        <a href="/" className="text-lg font-semibold tracking-tight">
          Tekton
        </a>
        <nav aria-label="Principal" className="flex items-center gap-1">
          <a href="#como-funciona" className={cn(link, 'max-md:hidden')}>
            Cómo funciona
          </a>
          <a href="#preguntas" className={cn(link, 'max-md:hidden')}>
            Preguntas
          </a>
          <a href={REPOSITORY} className={cn(link, 'max-md:hidden')}>
            Código
          </a>
          <ButtonLink href="#empezar" variant="glass">
            Mis casas
          </ButtonLink>
        </nav>
      </div>
    </header>
  )
}

function Hero() {
  return (
    <section className="relative flex h-[100svh] max-h-[1100px] min-h-[640px] flex-col overflow-hidden">
      <picture>
        <source media="(max-width: 767px)" srcSet={srcSet([heroPhoneSmall, heroPhone])} sizes="100vw" />
        <img
          src={hero.src}
          srcSet={srcSet([heroSmall, hero])}
          sizes="100vw"
          width={hero.width}
          height={hero.height}
          fetchPriority="high"
          alt="Una casa diseñada en Tekton al anochecer, con las luces encendidas y la pileta"
          className="absolute inset-0 size-full object-cover object-bottom"
        />
      </picture>
      <div
        aria-hidden
        className="absolute inset-0 bg-[linear-gradient(180deg,rgb(12_10_9/0.72)_0%,rgb(12_10_9/0.4)_36%,transparent_58%,transparent_74%,#0c0a09_100%)]"
      />
      <div className={cn(WIDTH, 'relative flex flex-col items-center gap-5 pt-28 text-center md:pt-32')}>
        <h1 className="max-w-4xl text-balance text-[2.6rem] font-semibold leading-[1.04] tracking-tight md:text-7xl">
          Diseñá tu casa en tu propio terreno
        </h1>
        <p className="max-w-xl text-pretty text-lg text-tk-text md:text-xl">
          Dibujala en 3D, mirá cómo le da el sol y llevale a tu arquitecto algo que pueda abrir y corregir.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <ButtonLink href="#empezar" size="lg">
            Empezar mi casa
          </ButtonLink>
          <ButtonLink href="#como-funciona" size="lg" variant="glass">
            Ver cómo funciona
          </ButtonLink>
        </div>
        <p className="text-sm text-tk-text-2">Gratis, sin cuenta y en el navegador.</p>
      </div>
    </section>
  )
}

function Screenshot({ photo, alt, sizes }: Shot & { sizes: string }) {
  return (
    <div
      className={cn(
        styles.rise,
        'overflow-hidden rounded-xl border border-white/15 bg-tk-bg shadow-[0_40px_120px_-30px_rgb(249_115_22/0.28)] md:rounded-2xl',
      )}
    >
      {/* En el celular, solo la parte 3D: la pantalla entera quedaría ilegible. */}
      {/* biome-ignore lint/performance/noImgElement: el optimizador está apagado (docs/portada.md); los tamaños ya vienen hechos. */}
      <img
        src={photo[1].src}
        srcSet={srcSet(photo)}
        sizes={sizes}
        width={photo[1].width}
        height={photo[1].height}
        alt={alt}
        loading="lazy"
        decoding="async"
        className="aspect-square w-full object-cover object-right md:aspect-[16/10]"
      />
    </div>
  )
}

function Steps() {
  return (
    <section
      id="como-funciona"
      aria-labelledby="como-funciona-titulo"
      className={cn(WIDTH, 'flex flex-col gap-20 py-24 md:gap-32 md:py-36')}
    >
      <h2 id="como-funciona-titulo" className={cn(TITLE, 'max-w-3xl')}>
        Del terreno vacío a una maqueta <span className="text-tk-link">que tu arquitecto entiende</span>
      </h2>
      <ol className="flex flex-col gap-20 md:gap-32">
        {STEPS.map(({ title, text, points, photo, alt }, i) => (
          <li
            key={title}
            className="grid items-center gap-8 lg:grid-cols-[1fr_2fr] lg:gap-14 lg:even:grid-cols-[2fr_1fr]"
          >
            <div className={cn('flex flex-col gap-4', i % 2 === 1 && 'lg:order-2')}>
              <span aria-hidden className="font-mono text-sm text-tk-link">
                {i + 1} / {STEPS.length}
              </span>
              <h3 className="text-balance text-2xl font-semibold tracking-tight md:text-3xl">{title}</h3>
              <p className="text-pretty text-tk-text-2 md:text-lg">{text}</p>
              <ul className="flex flex-col divide-y divide-white/10 border-y border-white/10 text-sm text-tk-text-2">
                {points.map((point) => (
                  <li key={point} className="py-2.5">
                    {point}
                  </li>
                ))}
              </ul>
            </div>
            <div className={cn(i % 2 === 1 && 'lg:order-1')}>
              <Screenshot
                photo={photo}
                alt={alt}
                sizes="(min-width: 1280px) 780px, (min-width: 768px) 100vw, 160vw"
              />
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}

function Start({ children }: { children: ReactNode }) {
  return (
    <section
      id="empezar"
      aria-labelledby="empezar-titulo"
      className="scroll-mt-4 border-y border-white/10 bg-[radial-gradient(90%_120%_at_50%_120%,rgb(194_100_60/0.55)_0%,rgb(122_62_46/0.35)_35%,transparent_75%)]"
    >
      <div className={cn(WIDTH, 'grid items-center gap-10 py-20 md:py-28 lg:grid-cols-2 lg:gap-16')}>
        <div className="flex flex-col gap-4">
          <h2 id="empezar-titulo" className={TITLE}>
            Ponele un nombre y empezá
          </h2>
          <p className="max-w-md text-pretty text-tk-text-2 md:text-lg">
            Lo primero que vas a cargar es el terreno. Se diseña más cómodo desde una computadora.
          </p>
        </div>
        {children}
      </div>
    </section>
  )
}

function Questions() {
  return (
    <section
      id="preguntas"
      aria-labelledby="preguntas-titulo"
      className={cn(WIDTH, 'grid gap-10 py-24 md:py-32 lg:grid-cols-[1fr_2fr] lg:gap-14')}
    >
      <h2 id="preguntas-titulo" className={TITLE}>
        Preguntas
      </h2>
      <dl className="grid gap-x-12 gap-y-10 md:grid-cols-2">
        {QUESTIONS.map(({ question, answer }) => (
          <div key={question} className="flex flex-col gap-2">
            <dt className="text-lg font-semibold">{question}</dt>
            <dd className="text-pretty text-tk-text-2">{answer}</dd>
          </div>
        ))}
      </dl>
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
