'use client'

import { ButtonLink, cn } from '@tekton/ui'
import { useRef } from 'react'
import { REPOSITORY, WIDTH } from './content'
import { Logo, Menu } from './icons'

const LINKS = [
  ['#como-funciona', 'Cómo funciona'],
  ['#preguntas', 'Preguntas'],
  [REPOSITORY, 'Código'],
  ['#empezar', 'Mis casas'],
] as const

const link =
  'rounded-full px-3 py-2.5 text-[15px] text-tk-text-2 hover:text-tk-text focus-visible:outline-2 focus-visible:outline-tk-link'

export function Header() {
  const menu = useRef<HTMLDetailsElement>(null)
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-tk-bg/70 backdrop-blur-xl">
      <div className={cn(WIDTH, 'flex h-[67px] items-center justify-between gap-4')}>
        <a
          href="#inicio"
          className="flex items-center gap-2.5 text-lg font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-tk-link"
        >
          <Logo />
          Tekton
        </a>
        <nav aria-label="Principal" className="flex items-center gap-2">
          <div className="flex items-center gap-2 max-md:hidden">
            {LINKS.map(([href, name]) => (
              <a key={name} href={href} className={link}>
                {name}
              </a>
            ))}
          </div>
          <ButtonLink href="#empezar">Empezar</ButtonLink>
          <details ref={menu} className="relative md:hidden">
            <summary className="grid size-11 cursor-pointer list-none place-items-center rounded-full border border-white/15 focus-visible:outline-2 focus-visible:outline-tk-link [&::-webkit-details-marker]:hidden">
              <span className="sr-only">Menú</span>
              <Menu />
            </summary>
            <div className="absolute right-0 top-13 flex w-52 flex-col rounded-2xl border border-white/15 bg-[#1c1917] p-2">
              {LINKS.map(([href, name]) => (
                <a
                  key={name}
                  href={href}
                  className={link}
                  onClick={() => {
                    if (menu.current) menu.current.open = false
                  }}
                >
                  {name}
                </a>
              ))}
            </div>
          </details>
        </nav>
      </div>
    </header>
  )
}
