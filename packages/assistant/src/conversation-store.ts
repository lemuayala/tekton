import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type Anthropic from '@anthropic-ai/sdk'
import type { ChatTranscript } from '@tekton/domain'
import { resolveDataDir } from '@tekton/storage'

/** `messages` es lo que recibe la IA y solo crece; `entries`, lo que se ve en pantalla. */
export interface Conversation extends ChatTranscript {
  messages: Anthropic.Beta.BetaMessageParam[]
}

export interface ConversationStore {
  load(projectId: string): Promise<Conversation>
  save(projectId: string, conversation: Conversation): Promise<void>
  clear(projectId: string): Promise<void>
}

const empty = (): Conversation => ({ messages: [], entries: [], costUsd: 0 })

/** Una charla por proyecto, en la carpeta de datos local (incluye las fotos que se mandaron). */
export function createFileConversationStore(dataDir = resolveDataDir()): ConversationStore {
  const folder = join(dataDir, 'chats')
  const fileOf = (projectId: string) => {
    if (!/^[\w-]+$/.test(projectId)) throw new Error('Proyecto inválido')
    return join(folder, `${projectId}.json`)
  }
  return {
    async load(projectId) {
      try {
        return JSON.parse(await readFile(fileOf(projectId), 'utf8')) as Conversation
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return empty()
        throw error
      }
    },
    async save(projectId, conversation) {
      const file = fileOf(projectId)
      await mkdir(folder, { recursive: true })
      // Se escribe aparte y se renombra: si la app se corta en el medio, queda la charla anterior entera.
      await writeFile(`${file}.tmp`, JSON.stringify(conversation), { encoding: 'utf8', mode: 0o600 })
      await rename(`${file}.tmp`, file)
    },
    clear: (projectId) => rm(fileOf(projectId), { force: true }),
  }
}
