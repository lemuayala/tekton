'use client'

import {
  type AssistantEntry,
  applyChatEvent,
  type ChatEntry,
  type ChatErrorCode,
  type ChatImage,
} from '@tekton/domain'
import { createContext, type ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react'
import * as api from './api'

type KeyState = 'loading' | 'missing' | 'ready'

interface Chat {
  keyState: KeyState
  entries: ChatEntry[]
  costUsd: number
  working: boolean
  error: ChatErrorCode | null
  /** Falso si no se guardó nada: la pantalla conserva lo escrito para mandarlo de nuevo. */
  send: (text: string, images: ChatImage[]) => Promise<boolean>
  stop: () => void
  restart: () => Promise<void>
  saveKey: (key: string) => Promise<void>
  removeKey: () => Promise<void>
}

const ChatContext = createContext<Chat | null>(null)

export function useChat(): Chat {
  const chat = useContext(ChatContext)
  if (!chat) throw new Error('useChat va adentro de ChatProvider')
  return chat
}

const codeOf = (error: unknown): ChatErrorCode => (error instanceof api.ChatFailure ? error.code : 'failed')

/** Vive por encima de los paneles: se puede cambiar de paso mientras la IA trabaja. */
export function ChatProvider({
  projectId,
  enabled,
  children,
}: {
  projectId: string
  enabled: boolean
  children: ReactNode
}) {
  const [keyState, setKeyState] = useState<KeyState>('loading')
  const [entries, setEntries] = useState<ChatEntry[]>([])
  const [costUsd, setCostUsd] = useState(0)
  const [working, setWorking] = useState(false)
  const [error, setError] = useState<ChatErrorCode | null>(null)
  const running = useRef<AbortController | null>(null)

  useEffect(() => {
    if (!enabled) return
    let current = true
    Promise.all([api.hasKey(), api.loadTranscript(projectId)])
      .then(([configured, transcript]) => {
        if (!current) return
        setKeyState(configured ? 'ready' : 'missing')
        setEntries(transcript.entries)
        setCostUsd(transcript.costUsd)
      })
      .catch((cause) => {
        if (!current) return
        setKeyState('missing')
        setError(codeOf(cause))
      })
    return () => {
      current = false
      running.current?.abort()
    }
  }, [projectId, enabled])

  const send = useCallback<Chat['send']>(
    async (text, images) => {
      if (running.current) return false
      const controller = new AbortController()
      running.current = controller
      setWorking(true)
      setError(null)

      const question: ChatEntry = { role: 'user', text, images: images.length }
      let answer: AssistantEntry = { role: 'assistant', text: '', steps: [] }
      let previous = entries
      let kept = true
      const show = () => setEntries([...previous, question, answer])
      show()

      try {
        for await (const event of api.sendMessage(projectId, { text, images }, controller.signal)) {
          if (event.type === 'cost') setCostUsd(event.costUsd)
          else if (event.type === 'error') {
            kept = event.kept
            setError(event.code)
            if (event.code === 'invalid_key') setKeyState('missing')
          }
          answer = applyChatEvent(answer, event)
          show()
        }
      } catch (cause) {
        // Se cortó la conexión con Tekton: lo guardado es la única verdad.
        const code = codeOf(cause)
        setError(code)
        if (code === 'no_key') setKeyState('missing')
        const saved = await api.loadTranscript(projectId).catch(() => null)
        kept = (saved?.entries.length ?? 0) > previous.length
        previous = saved?.entries ?? previous
        setEntries(previous)
      }
      if (!kept) setEntries(previous)
      running.current = null
      setWorking(false)
      return kept
    },
    [projectId, entries],
  )

  const chat: Chat = {
    keyState,
    entries,
    costUsd,
    working,
    error,
    send,
    stop: () => {
      api.stopMessage(projectId).catch((cause) => setError(codeOf(cause)))
    },
    restart: async () => {
      try {
        await api.clearTranscript(projectId)
        setEntries([])
        setCostUsd(0)
        setError(null)
      } catch (cause) {
        setError(codeOf(cause))
      }
    },
    saveKey: async (key) => {
      try {
        await api.saveKey(key)
        setKeyState('ready')
        setError(null)
      } catch (cause) {
        setError(codeOf(cause))
      }
    },
    removeKey: async () => {
      try {
        await api.removeKey()
        setKeyState('missing')
        setError(null)
      } catch (cause) {
        setError(codeOf(cause))
      }
    },
  }
  return <ChatContext.Provider value={chat}>{children}</ChatContext.Provider>
}
