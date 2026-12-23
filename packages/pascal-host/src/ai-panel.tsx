'use client'

import { Button, LearnCard } from '@tekton/ui'
import { useState } from 'react'
import { PanelBody, Section } from './fields'
import { useProjectId } from './project-context'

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

/** Panel "Tu IA": conecta la IA que la persona ya usa. Tekton no manda nada por su cuenta. */
export function AiPanel() {
  const projectId = useProjectId()
  const url = `${window.location.origin}/api/mcp`
  const open = `Usá Tekton y cargá el proyecto ${projectId}.`
  return (
    <PanelBody>
      <Section title="1. Conectá tu IA (una sola vez)">
        <p className="text-sm text-tk-text-2">
          Con Claude Code, pegá esto en una terminal. Después abrí un chat nuevo.
        </p>
        <Copyable label="comando para Claude Code" text={`claude mcp add --transport http tekton ${url}`} />
        <p className="text-sm text-tk-text-2">
          En otro programa con MCP instalado en esta computadora, agregá un servidor HTTP con esta dirección:
        </p>
        <Copyable label="dirección del servidor" text={url} />
      </Section>

      <Section title="2. Pedile algo en su chat">
        <p className="text-sm text-tk-text-2">Los cambios aparecen acá solos, sin recargar.</p>
        <Copyable
          label="dibujar mi lote desde fotos"
          text={`${open} Leé la guía y dibujá mi lote con las fotos, el croquis y el mapa que te paso. Al final decime qué estimaste y qué te falta saber.`}
        />
        <Copyable
          label="dónde conviene cada ambiente"
          text={`${open} Analizá el sol y decime dónde conviene el living, los dormitorios y el baño.`}
        />
        <Copyable
          label="revisar lo dibujado"
          text={`${open} Revisá lo que está dibujado y decime qué no cierra con las medidas del lote.`}
        />
      </Section>

      <LearnCard title="¿Por qué no hay un chat acá adentro?">
        Tekton usa la IA que ya tenés, así no pagás otra ni guardamos claves. Lo que le mandes, con tus fotos
        y tu ubicación, lo recibe la empresa de esa IA.
      </LearnCard>
    </PanelBody>
  )
}
