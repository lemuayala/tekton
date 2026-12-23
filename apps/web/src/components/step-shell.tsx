import { GlassPanel, LearnCard, StepNav } from '@tekton/ui'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { projectSteps, type StepId } from '@/lib/steps'

interface StepShellProps {
  projectId: string
  name: string
  step: StepId
  title: string
  milestone: string
  children: ReactNode
  learn: { title: string; body: string }
}

/** Pantalla de un paso que todavía no está construido: dice qué va a hacer y en qué hito llega. */
export function StepShell({ projectId, name, step, title, milestone, children, learn }: StepShellProps) {
  return (
    <main className="min-h-dvh bg-[radial-gradient(120%_80%_at_50%_0%,#1E2A4A_0%,#0C0A09_70%)]">
      <header className="flex flex-wrap items-center gap-3 px-4 py-3">
        <Link href="/" className="font-semibold">
          Tekton <span className="font-normal text-tk-dim">/ {name}</span>
        </Link>
        <div className="mx-auto">
          <StepNav
            steps={projectSteps(projectId)}
            current={step}
            renderLink={(s, props) => <Link href={s.href as never} {...props} />}
          />
        </div>
      </header>
      <div className="mx-auto grid max-w-4xl gap-5 px-4 py-10 md:grid-cols-[1.4fr_1fr]">
        <GlassPanel as="section" className="flex flex-col gap-3">
          <span className="w-fit rounded-full bg-yellow-400/15 px-3 py-0.5 text-xs text-yellow-200">
            {milestone}
          </span>
          <h1 className="text-2xl font-semibold">{title}</h1>
          <div className="text-tk-text-2">{children}</div>
        </GlassPanel>
        <LearnCard title={learn.title}>{learn.body}</LearnCard>
      </div>
    </main>
  )
}
