'use client'

import type { AssistantEntry, ChatEntry } from '@tekton/domain'
import { useEffect, useRef } from 'react'
import { ERROR_TEXT } from './messages'

/** Claude escribe con **negritas** y listas: se muestran sin sumar un intérprete de Markdown completo. */
function RichText({ text }: { text: string }) {
  const parts = text.replace(/^#+ /gm, '').split(/\*\*(.+?)\*\*/g)
  return (
    <p className="whitespace-pre-wrap break-words text-sm">
      {parts.map((part, i) =>
        // biome-ignore lint/suspicious/noArrayIndexKey: los pedazos no se reordenan, solo se agregan.
        i % 2 ? <strong key={i}>{part}</strong> : part,
      )}
    </p>
  )
}

function Answer({ entry, live }: { entry: AssistantEntry; live: boolean }) {
  const last = entry.steps.at(-1)
  return (
    <div className="flex flex-col gap-2">
      {live ? (
        <p className="animate-pulse text-xs text-tk-text-2 motion-reduce:animate-none">
          {last ?? 'Pensando…'}
        </p>
      ) : entry.steps.length ? (
        <details className="text-xs text-tk-text-2">
          <summary className="cursor-pointer">Lo que hizo ({entry.steps.length})</summary>
          <ol className="mt-1 list-decimal pl-5">
            {entry.steps.map((step, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: los pasos se repiten y nunca cambian de orden.
              <li key={i}>{step}</li>
            ))}
          </ol>
        </details>
      ) : null}
      {entry.text ? <RichText text={entry.text.trim()} /> : null}
      {entry.error && !live ? <p className="text-xs text-tk-dim">{ERROR_TEXT[entry.error]}</p> : null}
    </div>
  )
}

export function Transcript({ entries, working }: { entries: ChatEntry[]; working: boolean }) {
  const end = useRef<HTMLDivElement>(null)
  // biome-ignore lint/correctness/useExhaustiveDependencies: baja cada vez que llega algo nuevo.
  useEffect(() => {
    // Con llaves a propósito: en Edge y Chrome nuevos devuelve una promesa y React la tomaría como limpieza.
    void end.current?.scrollIntoView({ block: 'end' })
  }, [entries])
  return (
    <div role="log" aria-label="Charla con Claude" aria-busy={working} className="flex flex-col gap-4">
      {entries.map((entry, i) =>
        entry.role === 'user' ? (
          // biome-ignore lint/suspicious/noArrayIndexKey: la charla solo crece.
          <div key={i} className="ml-6 self-end rounded-xl border border-tk-line bg-tk-inset p-3">
            <p className="whitespace-pre-wrap break-words text-sm">{entry.text}</p>
            {entry.images ? (
              <p className="mt-1 text-xs text-tk-dim">
                {entry.images === 1 ? '1 foto' : `${entry.images} fotos`}
              </p>
            ) : null}
          </div>
        ) : (
          // biome-ignore lint/suspicious/noArrayIndexKey: la charla solo crece.
          <Answer key={i} entry={entry} live={working && i === entries.length - 1} />
        ),
      )}
      <div ref={end} />
    </div>
  )
}
