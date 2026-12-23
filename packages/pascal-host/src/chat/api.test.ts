import { describe, expect, it } from 'vitest'
import { readEvents } from './api'

describe('readEvents', () => {
  it('junta renglones y acentos partidos en cualquier lugar', async () => {
    const bytes = new TextEncoder().encode('{"type":"text","text":"Está"}\n{"type":"done"}\n')
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        for (const byte of bytes) controller.enqueue(new Uint8Array([byte]))
        controller.close()
      },
    })
    const events = []
    for await (const event of readEvents(body)) events.push(event)
    expect(events).toEqual([{ type: 'text', text: 'Está' }, { type: 'done' }])
  })
})
