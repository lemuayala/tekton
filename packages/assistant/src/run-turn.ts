import Anthropic from '@anthropic-ai/sdk'
import {
  type AssistantEntry,
  applyChatEvent,
  type ChatErrorCode,
  type ChatEvent,
  type ChatRequest,
} from '@tekton/domain'
import { CHAT_INSTRUCTIONS } from '@tekton/mcp'
import type { SceneStore } from '@tekton/storage'
import { costOf, createClaude, errorCodeOf, MODEL } from './claude'
import type { ConversationStore } from './conversation-store'
import { openProjectTools } from './project-tools'
import { CHAT_TOOLS } from './tools'

type Message = Anthropic.Beta.BetaMessageParam

/** Tope de idas y vueltas por pedido: frena un gasto sin fin si la IA se traba. */
const MAX_STEPS = 60
/** La API acepta 32 MB por pedido y la charla entera viaja en cada uno. */
const MAX_IMAGE_CHARS = 24_000_000

export interface TurnOptions {
  apiKey: string
  baseURL?: string | undefined
  scenes: SceneStore
  conversations: ConversationStore
  projectId: string
  request: ChatRequest
  signal: AbortSignal
}

const imageChars = (messages: Message[]): number =>
  messages
    .flatMap(({ content }) => (typeof content === 'string' ? [] : content))
    .reduce(
      (sum, b) => sum + (b?.type === 'image' && b.source.type === 'base64' ? b.source.data.length : 0),
      0,
    )

function userMessage({ text, images }: ChatRequest): Message {
  return {
    role: 'user',
    content: [
      ...images.map(({ mediaType, data }) => ({
        type: 'image' as const,
        source: { type: 'base64' as const, media_type: mediaType, data },
      })),
      { type: 'text', text },
    ],
  }
}

const STOP_ERRORS: Partial<Record<string, ChatErrorCode>> = {
  refusal: 'refused',
  max_tokens: 'cut_off',
  model_context_window_exceeded: 'too_large',
  // El SDK ya ejecutó la acción y no pidió otra respuesta: se llegó a MAX_STEPS.
  tool_use: 'step_limit',
}

/** Un pedido de la persona hasta la respuesta final, con todas las acciones que haga falta en el medio. */
export async function* runTurn(options: TurnOptions): AsyncGenerator<ChatEvent> {
  const { conversations, projectId, request, signal } = options
  const conversation = await conversations.load(projectId)
  const start = [...conversation.messages, userMessage(request)]
  if (imageChars(start) > MAX_IMAGE_CHARS) {
    yield { type: 'error', code: 'too_many_photos', kept: false }
    return
  }

  /** Lo último completo: nunca queda una acción pedida sin su resultado, aunque se corte en el medio. */
  let settled = start
  let entry: AssistantEntry = { role: 'assistant', text: '', steps: [] }
  let costUsd = conversation.costUsd
  let project: Awaited<ReturnType<typeof openProjectTools>> | undefined
  let failure: ChatErrorCode | undefined

  try {
    project = await openProjectTools(options.scenes, projectId)
    const claude = createClaude(options.apiKey, options.baseURL)
    let lastStop: string | null = null
    let steps = 0
    let retries = 0

    for (let finished = false; !finished; ) {
      const runner = claude.beta.messages.toolRunner(
        {
          model: MODEL,
          max_tokens: 64_000,
          max_iterations: MAX_STEPS - steps,
          betas: [
            'server-side-fallback-2026-07-01',
            'thinking-display-updates-2026-08-18',
            'thinking-binding-controls-2026-08-01',
          ],
          fallbacks: 'default',
          // Avisos cortos entre acciones. Si una versión nueva de Tekton cambia la guía, la charla vieja sigue andando.
          thinking: {
            type: 'adaptive',
            display: 'updates',
            block_binding: { prefix_mismatch_behavior: 'drop_block' },
          },
          output_config: { effort: 'medium' },
          cache_control: { type: 'ephemeral' },
          system: CHAT_INSTRUCTIONS,
          tools: project.tools,
          messages: settled,
          stream: true,
          // La charla la guarda Tekton: no queda otra copia del lado de la API.
          thread: false,
        },
        { signal },
      )
      try {
        for await (const stream of runner) {
          settled = [...runner.params.messages]
          for await (const event of stream) {
            const out = eventOf(event)
            if (!out) continue
            entry = applyChatEvent(entry, out)
            yield out
          }
          const message = await stream.finalMessage()
          lastStop = message.stop_reason
          steps += 1
          retries = 0
          costUsd += costOf(message.usage)
          yield { type: 'cost', costUsd }
          if (message.stop_reason === 'tool_use' && entry.text && !entry.text.endsWith('\n')) {
            const gap: ChatEvent = { type: 'text', text: '\n\n' }
            entry = applyChatEvent(entry, gap)
            yield gap
          }
        }
        settled = [...runner.params.messages]
        finished = true
      } catch (error) {
        // Datos de una acción que llegaron rotos, o la conexión cortada a mitad: se pide de nuevo desde lo completo.
        if (error instanceof Anthropic.APIError || signal.aborted || ++retries > 2) throw error
      }
    }
    failure = lastStop === null ? 'failed' : STOP_ERRORS[lastStop]
  } catch (error) {
    failure = signal.aborted ? 'stopped' : errorCodeOf(error)
    if (failure === 'failed') console.error('[tekton] Falló el chat', error)
  } finally {
    await project?.close()
    if (signal.aborted) failure ??= 'stopped'
    // Sin ninguna respuesta completa no se guarda nada: la persona puede mandar lo mismo otra vez.
    const kept = settled.length > start.length
    if (kept) {
      if (failure) entry = { ...entry, error: failure }
      await conversations.save(projectId, {
        messages: settled,
        entries: [
          ...conversation.entries,
          { role: 'user', text: request.text, images: request.images.length },
          entry,
        ],
        costUsd,
      })
    }
  }
  if (failure) yield { type: 'error', code: failure, kept: settled.length > start.length }
  yield { type: 'done' }
}

function eventOf(event: Anthropic.Beta.BetaRawMessageStreamEvent): ChatEvent | null {
  if (event.type === 'content_block_start' && event.content_block.type === 'tool_use') {
    return { type: 'step', text: CHAT_TOOLS[event.content_block.name] ?? 'Trabajando en la casa' }
  }
  if (event.type === 'content_block_delta' && event.delta.type === 'text_delta' && event.delta.text) {
    return { type: 'text', text: event.delta.text }
  }
  if (event.type === 'content_block_delta' && event.delta.type === 'thinking_delta' && event.delta.thinking) {
    return { type: 'step', text: event.delta.thinking }
  }
  return null
}
