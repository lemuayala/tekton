'use client'

import { Button } from '@tekton/ui'
import { useState } from 'react'
import { Composer } from './chat/composer'
import { KeyForm } from './chat/key-form'
import { ERROR_TEXT, formatCost, STARTERS } from './chat/messages'
import { Transcript } from './chat/transcript'
import { useChat } from './chat/use-chat'
import { PanelBody, Section } from './fields'
import { useProject } from './project-context'

function Copyable({ label, text }: { label: string; text: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setState('copied')
    } catch {
      setState('failed')
    }
  }
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-tk-line bg-tk-inset p-3">
      <p className="select-text whitespace-pre-wrap break-words text-sm">{text}</p>
      <div className="flex items-center gap-2">
        <Button variant="glass" aria-label={`Copiar: ${label}`} onClick={() => void copy()}>
          {state === 'copied' ? 'Copiado' : 'Copiar'}
        </Button>
        <output className="text-xs text-tk-dim">
          {state === 'failed' ? 'No se pudo copiar: seleccioná el texto.' : null}
        </output>
      </div>
    </div>
  )
}

/** Para quien ya paga otra IA: la conecta por MCP y no gasta en la API. */
function OwnAi() {
  const { id: projectId } = useProject()
  const url = `${window.location.origin}/api/mcp`
  const open = `Usá Tekton y cargá el proyecto ${projectId}.`
  return (
    <details className="flex flex-col gap-4 text-sm">
      <summary className="cursor-pointer font-semibold">Usar la IA que ya tenés</summary>
      <div className="mt-4 flex flex-col gap-6">
        <Section title="1. Conectala (una sola vez)">
          <p className="text-tk-text-2">
            Con Claude Code, pegá esto en una terminal. Después abrí un chat nuevo.
          </p>
          <Copyable label="comando para Claude Code" text={`claude mcp add --transport http tekton ${url}`} />
          <p className="text-tk-text-2">
            En otro programa con MCP instalado en esta computadora, agregá un servidor HTTP con esta
            dirección:
          </p>
          <Copyable label="dirección del servidor" text={url} />
        </Section>
        <Section title="2. Pedile algo en su chat">
          <p className="text-tk-text-2">Los cambios aparecen acá solos, sin recargar.</p>
          <Copyable
            label="dibujar mi lote desde fotos"
            text={`${open} Leé la guía y dibujá mi lote con las fotos, el croquis y el mapa que te paso. Al final decime qué estimaste y qué te falta saber.`}
          />
          {STARTERS.map((text) => (
            <Copyable key={text} label={text} text={`${open} ${text}`} />
          ))}
        </Section>
      </div>
    </details>
  )
}

function ChatFooter() {
  const { costUsd, entries, working, restart, removeKey } = useChat()
  const [confirming, setConfirming] = useState(false)
  if (confirming) {
    return (
      <div className="flex flex-col gap-2 text-xs text-tk-text-2">
        <p>¿Borrar esta charla? La casa queda como está.</p>
        <div className="flex gap-2">
          <Button
            variant="glass"
            onClick={() => {
              setConfirming(false)
              void restart()
            }}
          >
            Borrar charla
          </Button>
          <Button variant="glass" onClick={() => setConfirming(false)}>
            Cancelar
          </Button>
        </div>
      </div>
    )
  }
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-tk-text-2">
      {entries.length ? <span>Gasto aproximado: {formatCost(costUsd)}</span> : null}
      {entries.length ? (
        <button
          type="button"
          className="underline disabled:opacity-50"
          disabled={working}
          onClick={() => setConfirming(true)}
        >
          Chat nuevo
        </button>
      ) : null}
      <button
        type="button"
        className="underline disabled:opacity-50"
        disabled={working}
        onClick={() => void removeKey()}
      >
        Quitar la clave
      </button>
    </div>
  )
}

/** La edición web no manda nada a ningún servidor, así que no puede tener la IA adentro. */
function OnlyOnYourComputer() {
  return (
    <PanelBody>
      <Section title="La IA está en la versión para tu computadora">
        <p className="text-sm text-tk-text-2">
          Acá tu casa queda solo en este navegador. Para diseñar con Claude, instalá Tekton en tu computadora:
          es gratis, y ahí tu clave queda guardada solo en tu equipo.
        </p>
        <a
          className="text-sm text-tk-link underline"
          href="https://github.com/lemuayala/tekton"
          target="_blank"
          rel="noreferrer"
        >
          Cómo instalarlo
        </a>
        <p className="text-sm text-tk-text-2">
          Para llevar esta casa, andá a “Llevar al arquitecto”, descargá la copia de Tekton y abrila allá.
        </p>
      </Section>
    </PanelBody>
  )
}

export function AiPanel() {
  return useProject().assistant ? <ChatPanel /> : <OnlyOnYourComputer />
}

/** Panel "Tu IA": el chat con Claude y, para quien prefiera, cómo conectar otra IA. */
function ChatPanel() {
  const { keyState, entries, working, error, send } = useChat()
  const ready = keyState === 'ready'
  const last = entries.at(-1)
  /** Si el aviso ya quedó escrito en la charla, no se repite abajo. */
  const alert = error && !(last?.role === 'assistant' && last.error) ? ERROR_TEXT[error] : null
  return (
    <div data-testid="tekton-panel" className="flex h-full flex-col text-tk-text">
      <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-4">
        {keyState === 'loading' ? <p className="text-sm text-tk-dim">Abriendo el chat…</p> : null}
        {keyState === 'missing' ? <KeyForm /> : null}
        {entries.length ? <Transcript entries={entries} working={working} /> : null}
        {ready && !entries.length ? (
          <Section title="Pedile algo a Claude">
            <p className="text-sm text-tk-text-2">
              Contale qué querés o mandale fotos y el croquis con medidas. Dibuja en tu casa y lo ves al lado.
              Lo que mandes, con las fotos y la ubicación del lote, lo recibe Anthropic, la empresa de Claude.
            </p>
            {STARTERS.map((text) => (
              <button
                key={text}
                type="button"
                className="rounded-lg border border-tk-line bg-tk-inset p-3 text-left text-sm hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-tk-link"
                onClick={() => void send(text, [])}
              >
                {text}
              </button>
            ))}
          </Section>
        ) : null}
        <div role="alert">{alert ? <p className="text-sm text-red-300">{alert}</p> : null}</div>
        {ready ? <ChatFooter /> : null}
        {keyState === 'loading' || entries.length ? null : <OwnAi />}
      </div>
      {ready ? <Composer /> : null}
    </div>
  )
}
