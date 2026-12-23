'use client'

import { PROJECT_COPY_MAX_BYTES, type ProjectCopy, readProjectCopy } from '@tekton/domain'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

/** Abre una "Copia de Tekton" como proyecto nuevo: nunca pisa uno que ya está. */
export function OpenCopy({ create }: { create: (copy: ProjectCopy) => Promise<string> }) {
  const router = useRouter()
  const [problem, setProblem] = useState<string | null>(null)

  const open = async (file: File) => {
    setProblem(null)
    const copy = file.size <= PROJECT_COPY_MAX_BYTES ? readProjectCopy(await file.text()) : null
    if (!copy) return setProblem('Ese archivo no es una copia de Tekton.')
    try {
      router.push(`/proyecto/${await create(copy)}`)
    } catch {
      setProblem('No se pudo abrir la copia.')
    }
  }

  return (
    <div className="flex flex-col gap-1 text-sm">
      <label className="w-fit cursor-pointer text-tk-link underline focus-within:outline-2 focus-within:outline-tk-link">
        Abrir una copia
        <input
          type="file"
          accept=".json,application/json"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (file) void open(file)
          }}
        />
      </label>
      <p role="alert" className="text-red-300">
        {problem}
      </p>
    </div>
  )
}

async function createLocally({ name, graph }: ProjectCopy): Promise<string> {
  const res = await fetch('/api/scenes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, graph }),
  })
  if (!res.ok) throw new Error(`No se pudo crear (${res.status})`)
  return ((await res.json()) as { id: string }).id
}

export const OpenCopyLocally = () => <OpenCopy create={createLocally} />
