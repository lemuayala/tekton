import { ChatErrorCode, ChatEvent, type ChatImage, ChatTranscript } from '@tekton/domain'

export class ChatFailure extends Error {
  constructor(readonly code: ChatErrorCode) {
    super(code)
  }
}

async function request(url: string, init?: RequestInit): Promise<Response> {
  let response: Response
  try {
    response = await fetch(url, { cache: 'no-store', ...init })
  } catch (error) {
    throw new ChatFailure(error instanceof DOMException && error.name === 'AbortError' ? 'stopped' : 'failed')
  }
  if (response.ok) return response
  const body = (await response.json().catch(() => null)) as { code?: unknown } | null
  const code = ChatErrorCode.safeParse(body?.code)
  throw new ChatFailure(code.success ? code.data : 'failed')
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

const KEY_URL = '/api/assistant-key'
const chatUrl = (projectId: string) => `/api/chat/${encodeURIComponent(projectId)}`

export const hasKey = async () =>
  ((await (await request(KEY_URL)).json()) as { configured: boolean }).configured
export const saveKey = (key: string) => request(KEY_URL, json('PUT', { key }))
export const removeKey = () => request(KEY_URL, { method: 'DELETE' })

export const loadTranscript = async (projectId: string) =>
  ChatTranscript.parse(await (await request(chatUrl(projectId))).json())
export const stopMessage = (projectId: string) => request(`${chatUrl(projectId)}/stop`, { method: 'POST' })
export const clearTranscript = (projectId: string) => request(chatUrl(projectId), { method: 'DELETE' })

/** Separa los renglones de una respuesta que llega en pedazos de cualquier tamaño. */
export async function* readEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<ChatEvent> {
  const reader = body
    .pipeThrough(new TextDecoderStream() as ReadableWritablePair<string, Uint8Array>)
    .getReader()
  let pending = ''
  for (;;) {
    const { value, done } = await reader.read()
    pending += value ?? ''
    const lines = pending.split('\n')
    pending = done ? '' : (lines.pop() ?? '')
    for (const line of lines) if (line) yield ChatEvent.parse(JSON.parse(line))
    if (done) return
  }
}

export async function* sendMessage(
  projectId: string,
  message: { text: string; images: ChatImage[] },
  signal: AbortSignal,
): AsyncGenerator<ChatEvent> {
  const { body } = await request(chatUrl(projectId), { ...json('POST', message), signal })
  if (!body) throw new ChatFailure('failed')
  yield* readEvents(body)
}
