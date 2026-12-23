'use client'

import { Button } from '@tekton/ui'
import { type FormEvent, useId, useState } from 'react'
import { Section } from '../fields'
import { useChat } from './use-chat'

/** Carga de la clave. Va directo al servidor de esta computadora y no se vuelve a mostrar. */
export function KeyForm() {
  const { saveKey } = useChat()
  const id = useId()
  const [key, setKey] = useState('')
  const [checking, setChecking] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setChecking(true)
    await saveKey(key)
    setChecking(false)
  }

  return (
    <Section title="Conectá Claude">
      <p className="text-sm text-tk-text-2">
        Para chatear acá hace falta una clave de la API de Claude. Se paga por uso y va aparte de la
        suscripción de claude.ai. Se crea en{' '}
        <a
          className="text-tk-link underline"
          href="https://platform.claude.com/settings/keys"
          target="_blank"
          rel="noreferrer"
        >
          la consola de Claude
        </a>
        .
      </p>
      <form className="flex flex-col gap-2" onSubmit={(event) => void submit(event)}>
        <label htmlFor={id} className="text-xs text-tk-text-2">
          Clave de Claude
        </label>
        <input
          id={id}
          type="password"
          autoComplete="off"
          spellCheck={false}
          placeholder="sk-ant-…"
          className="h-9 rounded-lg border border-tk-line bg-tk-inset px-3 text-sm outline-none focus-visible:outline-2 focus-visible:outline-tk-link"
          value={key}
          onChange={(event) => setKey(event.target.value)}
        />
        <Button type="submit" disabled={checking || !key.trim()}>
          {checking ? 'Comprobando…' : 'Guardar clave'}
        </Button>
        <p className="text-xs text-tk-dim">
          Queda guardada solo en esta computadora. Comprobarla no gasta. Poné un límite de gasto en la
          consola.
        </p>
      </form>
    </Section>
  )
}
