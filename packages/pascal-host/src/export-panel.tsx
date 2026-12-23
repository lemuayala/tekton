'use client'

import { exportFloorplanPdf, useEditor } from '@pascal-app/editor'
import { Button, LearnCard } from '@tekton/ui'
import { useState } from 'react'
import { PanelBody, Section } from './fields'

const FILES = [
  { id: 'pdf', label: 'Planta en PDF', detail: 'El plano dibujado, para imprimir y marcar.' },
  { id: 'ifc', label: 'Modelo IFC', detail: 'Para el programa del arquitecto: muros y aberturas editables.' },
  { id: 'glb', label: 'Maqueta GLB', detail: 'Para mirarla en 3D en el celular o en la web.' },
] as const

type FileId = (typeof FILES)[number]['id']

/** Panel "Llevar al arquitecto": los exportadores de Pascal, con nombres y explicación para el dueño. */
export function ExportPanel() {
  const modelExport = useEditor((s) => s.modelExport)
  const [busy, setBusy] = useState<FileId | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const download = async (id: FileId) => {
    setBusy(id)
    setMessage(null)
    try {
      if (id === 'pdf') await exportFloorplanPdf('full')
      else if (!(await modelExport?.(id, {}))) throw new Error('el exportador no devolvió un archivo')
      setMessage('Listo: está en tus descargas.')
    } catch (error) {
      setMessage(`No se pudo exportar: ${error instanceof Error ? error.message : 'error desconocido'}`)
    } finally {
      setBusy(null)
    }
  }

  return (
    <PanelBody>
      <Section title="Archivos para tu arquitecto">
        {FILES.map(({ id, label, detail }) => (
          <div key={id} className="flex items-center justify-between gap-3">
            <span className="flex flex-col text-sm">
              {label}
              <span className="text-xs text-tk-dim">{detail}</span>
            </span>
            <Button
              variant="glass"
              aria-label={`Descargar ${label}`}
              disabled={busy !== null || (id !== 'pdf' && !modelExport)}
              onClick={() => void download(id)}
            >
              {busy === id ? 'Armando…' : 'Descargar'}
            </Button>
          </div>
        ))}
        <output className="text-xs text-tk-text-2">{message}</output>
      </Section>
      <LearnCard title="¿Qué es un archivo IFC?">
        El formato abierto de los programas de arquitectura. Guarda muros, aberturas y ambientes como objetos:
        tu arquitecto los corrige en vez de redibujarlos.
      </LearnCard>
    </PanelBody>
  )
}
