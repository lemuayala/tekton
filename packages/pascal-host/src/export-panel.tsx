'use client'

import { exportFloorplanPdf, getSavedSceneDocument, useEditor } from '@pascal-app/editor'
import { createProjectCopy, projectCopyFileName } from '@tekton/domain'
import { Button, LearnCard } from '@tekton/ui'
import { useState } from 'react'
import { PanelBody, Section } from './fields'
import { useProject } from './project-context'

const FILES = [
  { id: 'pdf', label: 'Planta en PDF', detail: 'El plano dibujado, para imprimir y marcar.' },
  { id: 'ifc', label: 'Modelo IFC', detail: 'Para el programa del arquitecto: muros y aberturas editables.' },
  { id: 'glb', label: 'Maqueta GLB', detail: 'Para mirarla en 3D en el celular o en la web.' },
  {
    id: 'copy',
    label: 'Copia de Tekton',
    detail: 'Tu respaldo. Se abre desde el inicio, en la web o en otra computadora.',
  },
] as const

type FileId = (typeof FILES)[number]['id']

function downloadCopy(name: string) {
  const copy = createProjectCopy(name, getSavedSceneDocument())
  const url = URL.createObjectURL(new Blob([JSON.stringify(copy)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = projectCopyFileName(name)
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

/** Panel "Llevar al arquitecto": los exportadores de Pascal, con nombres y explicación para el dueño. */
export function ExportPanel() {
  const modelExport = useEditor((s) => s.modelExport)
  const { name } = useProject()
  const [busy, setBusy] = useState<FileId | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const download = async (id: FileId) => {
    setBusy(id)
    setMessage(null)
    try {
      if (id === 'pdf') await exportFloorplanPdf('full')
      else if (id === 'copy') downloadCopy(name)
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
      <Section title="Archivos para descargar">
        {FILES.map(({ id, label, detail }) => (
          <div key={id} className="flex items-center justify-between gap-3">
            <span className="flex flex-col text-sm">
              {label}
              <span className="text-xs text-tk-dim">{detail}</span>
            </span>
            <Button
              variant="glass"
              aria-label={`Descargar ${label}`}
              disabled={busy !== null || ((id === 'glb' || id === 'ifc') && !modelExport)}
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
