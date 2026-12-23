import { createServer, type ServerResponse } from 'node:http'
import type { AddressInfo } from 'node:net'

/** Clave inventada: solo la acepta este servidor de prueba. */
export const TEST_KEY = 'sk-ant-prueba-local-0000'

interface Block {
  type: string
  text?: string
  is_error?: boolean
  content?: unknown
}
export interface FakeRequest {
  model: string
  system: unknown
  tools: { name: string }[]
  messages: { role: string; content: string | Block[] }[]
}

type Reply =
  | { text: string; hang?: boolean }
  | { tools: { name: string; input: object }[]; note?: string }
  | { status: number; type: string; message: string }

const living = {
  name: 'create_room',
  input: {
    name: 'Living',
    polygon: [
      [-4, -3],
      [3, -3],
      [3, 3],
      [-4, 3],
    ],
  },
}

/** Decide como lo haría la IA: mira el último mensaje y pide una acción o contesta. */
function replyTo({ messages }: FakeRequest): Reply {
  const last = messages.at(-1)?.content ?? ''
  const blocks: Block[] = typeof last === 'string' ? [{ type: 'text', text: last }] : last
  const result = blocks.find((b) => b.type === 'tool_result')
  if (result) return { text: result.is_error ? 'No pude dibujarlo.' : 'Listo, ya está el living.' }
  const text = blocks.map((b) => b.text ?? '').join(' ')
  if (/living/i.test(text)) return { note: 'Primero dibujo el living', tools: [living] }
  if (/dos cosas/i.test(text)) return { tools: [living, { name: 'get_lot', input: {} }] }
  if (/saldo/i.test(text)) {
    const message = 'Your credit balance is too low to access the Anthropic API.'
    return { status: 400, type: 'invalid_request_error', message }
  }
  if (/despacio/i.test(text)) return { text: 'Voy pensando', hang: true }
  return { text: `Recibí ${blocks.filter((b) => b.type === 'image').length} fotos.` }
}

function stream(res: ServerResponse, model: string, reply: Exclude<Reply, { status: number }>) {
  const send = (type: string, data: object) =>
    res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`)
  const id = Math.random().toString(36).slice(2)
  res.writeHead(200, { 'content-type': 'text/event-stream' })
  send('message_start', {
    message: {
      id: `msg_${id}`,
      type: 'message',
      role: 'assistant',
      model,
      content: [],
      stop_reason: null,
      stop_sequence: null,
      usage: { input_tokens: 1000, output_tokens: 1 },
    },
  })
  let index = 0
  const block = (start: object, ...deltas: object[]) => {
    send('content_block_start', { index, content_block: start })
    for (const delta of deltas) send('content_block_delta', { index, delta })
    send('content_block_stop', { index: index++ })
  }
  if ('text' in reply) {
    if (reply.hang) {
      send('content_block_start', { index, content_block: { type: 'text', text: '' } })
      send('content_block_delta', { index, delta: { type: 'text_delta', text: reply.text } })
      return
    }
    block({ type: 'text', text: '' }, { type: 'text_delta', text: reply.text })
  } else {
    if (reply.note) {
      block(
        { type: 'thinking', thinking: '', signature: '' },
        { type: 'thinking_delta', thinking: reply.note },
        { type: 'signature_delta', signature: 'firma' },
      )
    }
    reply.tools.forEach(({ name, input }, n) => {
      block(
        { type: 'tool_use', id: `toolu_${id}_${n}`, name, input: {} },
        { type: 'input_json_delta', partial_json: JSON.stringify(input) },
      )
    })
  }
  const stop_reason = 'text' in reply ? 'end_turn' : 'tool_use'
  send('message_delta', { delta: { stop_reason, stop_sequence: null }, usage: { output_tokens: 100 } })
  send('message_stop', {})
  res.end()
}

/** Imita la API de Claude en esta computadora, para probar el chat entero sin gastar. */
export async function startFakeClaude(port = 0) {
  const requests: FakeRequest[] = []
  const server = createServer(async (req, res) => {
    const fail = (status: number, type: string, message: string) => {
      res.writeHead(status, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ type: 'error', error: { type, message } }))
    }
    if (req.url === '/') return res.end('ok')
    if (req.headers.authorization !== `Bearer ${TEST_KEY}`)
      return fail(401, 'authentication_error', 'invalid bearer token')
    if (req.method === 'GET') {
      res.writeHead(200, { 'content-type': 'application/json' })
      return res.end(JSON.stringify({ type: 'model', id: 'claude-opus-5-6' }))
    }
    const chunks: Buffer[] = []
    for await (const chunk of req) chunks.push(chunk as Buffer)
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8')) as FakeRequest
    requests.push(body)
    const reply = replyTo(body)
    if ('status' in reply) return fail(reply.status, reply.type, reply.message)
    stream(res, body.model, reply)
  })
  await new Promise<void>((resolve) => server.listen(port, '127.0.0.1', resolve))
  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    requests,
    close: () => {
      server.closeAllConnections()
      server.close()
    },
  }
}

// `node fake-claude.ts 3102` lo deja andando para las pruebas de punta a punta.
if (process.argv[1]?.endsWith('fake-claude.ts')) await startFakeClaude(Number(process.argv[2]))
