import Anthropic from '@anthropic-ai/sdk'
import type { ChatErrorCode } from '@tekton/domain'

export const MODEL = 'claude-opus-5-6'

/** Dólares por millón de tokens de Claude Opus 5.6 (diciembre de 2026). */
const PRICE = { input: 4, output: 20, cacheWrite: 5, cacheRead: 0.2 } as const

/** Aproximado: si responde el modelo de reemplazo, su precio puede ser otro. */
export function costOf(usage: Anthropic.Beta.BetaUsage): number {
  const total =
    usage.input_tokens * PRICE.input +
    usage.output_tokens * PRICE.output +
    (usage.cache_creation_input_tokens ?? 0) * PRICE.cacheWrite +
    (usage.cache_read_input_tokens ?? 0) * PRICE.cacheRead
  return total / 1_000_000
}

/**
 * Siempre con la clave que cargó la persona y a la dirección oficial: ignora las variables ANTHROPIC_* del entorno,
 * para no gastar de otra cuenta sin avisar. `baseURL` es para las pruebas.
 */
export function createClaude(apiKey: string, baseURL = 'https://api.anthropic.com'): Anthropic {
  return new Anthropic({ apiKey, authToken: null, baseURL })
}

export function errorCodeOf(error: unknown): ChatErrorCode {
  if (error instanceof Anthropic.APIUserAbortError) return 'stopped'
  if (error instanceof Anthropic.AuthenticationError) return 'invalid_key'
  if (error instanceof Anthropic.PermissionDeniedError) return 'invalid_key'
  if (error instanceof Anthropic.APIError && error.errorCode?.includes('spend_limit')) return 'no_credit'
  if (error instanceof Anthropic.RateLimitError) return 'rate_limited'
  if (error instanceof Anthropic.APIConnectionError) return 'unreachable'
  if (error instanceof Anthropic.APIError) {
    if (error.status === 402 || error.type === 'billing_error') return 'no_credit'
    if (error.status === 413) return 'too_large'
    // La API avisa la falta de saldo como un 400 común: el texto es lo único que la distingue.
    if (error.status === 400 && /credit balance/i.test(error.message)) return 'no_credit'
    if (error.status !== undefined && error.status >= 500) return 'unreachable'
  }
  return 'failed'
}

/** Pregunta por el modelo: no gasta y dice si la clave sirve. */
export async function checkKey(apiKey: string, baseURL?: string): Promise<ChatErrorCode | null> {
  try {
    await createClaude(apiKey, baseURL).models.retrieve(MODEL)
    return null
  } catch (error) {
    return errorCodeOf(error)
  }
}
