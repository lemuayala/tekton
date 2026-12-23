import { describe, expect, it } from 'vitest'
import { applyChatEvent, ChatRequest } from './chat'

describe('chat', () => {
  it('rechaza un mensaje vacío y una foto que no es una imagen admitida', () => {
    expect(ChatRequest.safeParse({ text: '  ' }).success).toBe(false)
    const images = [{ mediaType: 'image/svg+xml', data: 'AAAA' }]
    expect(ChatRequest.safeParse({ text: 'hola', images }).success).toBe(false)
  })

  it('arma la respuesta sin repetir el mismo paso seguido', () => {
    const empty = { role: 'assistant' as const, text: '', steps: [] }
    const wall = { type: 'step' as const, text: 'Dibujando una pared' }
    const entry = [wall, wall, { type: 'text' as const, text: 'Listo' }].reduce(applyChatEvent, empty)
    expect(entry).toEqual({ role: 'assistant', text: 'Listo', steps: ['Dibujando una pared'] })
  })
})
