'use client'

import { CHAT_LIMITS } from '@tekton/domain'
import { Button } from '@tekton/ui'
import { ImagePlus, X } from 'lucide-react'
import { type FormEvent, useId, useRef, useState } from 'react'
import { type Photo, readPhoto } from './photos'
import { useChat } from './use-chat'

export function Composer() {
  const { send, stop, working } = useChat()
  const id = useId()
  const [text, setText] = useState('')
  const [photos, setPhotos] = useState<Photo[]>([])
  const [notice, setNotice] = useState<string | null>(null)
  const picker = useRef<HTMLInputElement>(null)

  const addPhotos = async (files: File[]) => {
    const room = CHAT_LIMITS.imagesPerMessage - photos.length
    const results = await Promise.allSettled(files.slice(0, room).map(readPhoto))
    setPhotos((now) => [...now, ...results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []))])
    const failed = results.filter((r) => r.status === 'rejected').length
    if (files.length > room) setNotice(`Entran hasta ${CHAT_LIMITS.imagesPerMessage} fotos por mensaje.`)
    else setNotice(failed ? 'Hubo fotos que no se pudieron abrir. Pasalas a JPG o PNG.' : null)
  }

  const submit = async (event?: FormEvent) => {
    event?.preventDefault()
    if (working || !text.trim()) return
    const draft = { text, photos }
    setText('')
    setPhotos([])
    const kept = await send(
      draft.text.trim(),
      draft.photos.map(({ mediaType, data }) => ({ mediaType, data })),
    )
    if (kept) return
    setText((now) => now || draft.text)
    setPhotos((now) => (now.length ? now : draft.photos))
  }

  return (
    <form
      className="flex flex-col gap-2 border-t border-tk-line p-4"
      onSubmit={(event) => void submit(event)}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault()
        void addPhotos([...event.dataTransfer.files])
      }}
    >
      {photos.length ? (
        <ul className="flex flex-wrap gap-2" aria-label="Fotos para mandar">
          {photos.map((photo) => (
            <li key={photo.id} className="relative">
              {/* biome-ignore lint/performance/noImgElement: es una miniatura en memoria, no un archivo servido. */}
              <img src={photo.preview} alt={photo.name} className="size-14 rounded-lg object-cover" />
              <button
                type="button"
                aria-label={`Quitar ${photo.name}`}
                className="absolute -top-1.5 -right-1.5 grid size-6 place-items-center rounded-full border border-tk-line bg-tk-bg"
                onClick={() => setPhotos((now) => now.filter((p) => p.id !== photo.id))}
              >
                <X size={12} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <label htmlFor={id} className="sr-only">
        Mensaje para Claude
      </label>
      <textarea
        id={id}
        rows={3}
        maxLength={CHAT_LIMITS.textLength}
        placeholder="Pedile algo sobre tu casa…"
        className="resize-none rounded-lg border border-tk-line bg-tk-inset p-3 text-sm outline-none focus-visible:outline-2 focus-visible:outline-tk-link"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onPaste={(event) => {
          const files = [...event.clipboardData.files]
          if (files.length) void addPhotos(files)
        }}
        onKeyDown={(event) => {
          // El editor 3D usa letras sueltas como atajos: lo que se escribe acá no le tiene que llegar.
          event.stopPropagation()
          if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
          event.preventDefault()
          void submit()
        }}
      />
      {notice ? <output className="text-xs text-tk-text-2">{notice}</output> : null}
      <div className="flex items-center justify-between gap-2">
        <input
          ref={picker}
          type="file"
          accept="image/*"
          multiple
          hidden
          data-testid="chat-photos"
          onChange={(event) => {
            void addPhotos([...(event.target.files ?? [])])
            event.target.value = ''
          }}
        />
        <Button variant="glass" onClick={() => picker.current?.click()}>
          <ImagePlus size={16} aria-hidden /> Fotos
        </Button>
        {working ? (
          <Button variant="glass" onClick={stop}>
            Frenar
          </Button>
        ) : (
          <Button type="submit" disabled={!text.trim()}>
            Mandar
          </Button>
        )}
      </div>
    </form>
  )
}
