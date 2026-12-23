import { z } from 'zod'

/** Contrato del chat entre la pantalla y el servidor. No nombra a ningún proveedor de IA. */
export const CHAT_LIMITS = { imagesPerMessage: 20, textLength: 20_000 } as const

export const ChatImage = z.object({
  mediaType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  /** Base64 sin encabezado `data:`. */
  data: z.base64().min(1),
})
export type ChatImage = z.infer<typeof ChatImage>

export const ChatRequest = z.object({
  text: z.string().trim().min(1).max(CHAT_LIMITS.textLength),
  images: z.array(ChatImage).max(CHAT_LIMITS.imagesPerMessage).default([]),
})
export type ChatRequest = z.infer<typeof ChatRequest>

export const ChatErrorCode = z.enum([
  'no_key',
  'invalid_key',
  'no_credit',
  'rate_limited',
  'too_large',
  'too_many_photos',
  'refused',
  'cut_off',
  'step_limit',
  'busy',
  'unreachable',
  'stopped',
  'failed',
])
export type ChatErrorCode = z.infer<typeof ChatErrorCode>

/** Lo que se ve en pantalla de cada mensaje. */
export const ChatEntry = z.discriminatedUnion('role', [
  z.object({ role: z.literal('user'), text: z.string(), images: z.number().int().nonnegative() }),
  z.object({
    role: z.literal('assistant'),
    text: z.string(),
    steps: z.array(z.string()),
    error: ChatErrorCode.optional(),
  }),
])
export type ChatEntry = z.infer<typeof ChatEntry>
export type AssistantEntry = Extract<ChatEntry, { role: 'assistant' }>

export const ChatTranscript = z.object({ entries: z.array(ChatEntry), costUsd: z.number().nonnegative() })
export type ChatTranscript = z.infer<typeof ChatTranscript>

/** Un renglón JSON por evento mientras la IA trabaja. */
export const ChatEvent = z.discriminatedUnion('type', [
  z.object({ type: z.literal('text'), text: z.string() }),
  z.object({ type: z.literal('step'), text: z.string() }),
  z.object({ type: z.literal('cost'), costUsd: z.number().nonnegative() }),
  z.object({ type: z.literal('error'), code: ChatErrorCode, kept: z.boolean() }),
  z.object({ type: z.literal('done') }),
])
export type ChatEvent = z.infer<typeof ChatEvent>

/** Suma un evento a la respuesta en curso. Lo usan la pantalla y el servidor, así muestran lo mismo. */
export function applyChatEvent(entry: AssistantEntry, event: ChatEvent): AssistantEntry {
  switch (event.type) {
    case 'text':
      return { ...entry, text: entry.text + event.text }
    case 'step':
      return entry.steps.at(-1) === event.text ? entry : { ...entry, steps: [...entry.steps, event.text] }
    case 'error':
      return { ...entry, error: event.code }
    default:
      return entry
  }
}
