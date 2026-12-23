#!/usr/bin/env node
/**
 * Cliente de consola para el MCP de Tekton: para probar la conexión, o para agentes que solo tienen una terminal.
 *
 *   node scripts/mcp.mjs                         lista las herramientas
 *   node scripts/mcp.mjs create_room             muestra qué recibe una herramienta
 *   node scripts/mcp.mjs --run pasos.json        ejecuta pasos en orden: [["load_scene", {"id": "…"}], ["get_lot", {}]]
 *   … | node scripts/mcp.mjs --run -             lo mismo, leyendo los pasos de la entrada
 *
 * Cada ejecución es una sesión nueva: el primer paso casi siempre es load_scene.
 */
import { readFileSync } from 'node:fs'

const url = process.env.TEKTON_MCP_URL ?? 'http://localhost:3100/api/mcp'
let session
let nextId = 1

async function send(method, params, { notification = false } = {}) {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
      ...(session ? { 'mcp-session-id': session } : {}),
    },
    body: JSON.stringify({ jsonrpc: '2.0', method, params, ...(notification ? {} : { id: nextId++ }) }),
  }).catch(() => {
    throw new Error(`No hay respuesta en ${url}. ¿Está andando la app (pnpm dev)?`)
  })
  session ??= response.headers.get('mcp-session-id')
  if (notification) return undefined
  const text = await response.text()
  const event = text.split('\n').findLast((line) => line.startsWith('data: {'))
  const message = JSON.parse(event ? event.slice(6) : text)
  if (message.error) throw new Error(message.error.message)
  return message.result
}

async function main([first, second]) {
  await send('initialize', {
    protocolVersion: '2025-06-18',
    capabilities: {},
    clientInfo: { name: 'tekton-consola', version: '1' },
  })
  await send('notifications/initialized', {}, { notification: true })

  if (first !== '--run') {
    const { tools } = await send('tools/list', {})
    if (!first) return console.log(tools.map((t) => t.name).join('\n'))
    const tool = tools.find((t) => t.name === first)
    if (!tool) throw new Error(`No existe la herramienta "${first}"`)
    return console.log(`${tool.description}\n\n${JSON.stringify(tool.inputSchema, null, 2)}`)
  }

  const steps = JSON.parse(readFileSync(second === '-' ? 0 : second, 'utf8'))
  for (const [name, args = {}] of steps) {
    const result = await send('tools/call', { name, arguments: args })
    console.log(`\n## ${name}${result.isError ? ' (error)' : ''}`)
    for (const part of result.content) console.log(part.type === 'text' ? part.text : `[${part.type}]`)
    if (result.isError) process.exitCode = 1
    if (result.isError) break
  }
}

main(process.argv.slice(2)).catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
