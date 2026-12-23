import { mcpTools } from '@anthropic-ai/sdk/helpers/beta/mcp'
import { Client, InMemoryTransport } from '@modelcontextprotocol/client'
import { createTektonMcpServer } from '@tekton/mcp'
import type { SceneStore } from '@tekton/storage'
import { CHAT_TOOLS } from './tools'

type McpBridge = Parameters<typeof mcpTools>[1]
type ToolCall = Parameters<McpBridge['callTool']>[0]

/** Las mismas acciones que ve cualquier IA conectada por MCP, sin red y con el proyecto ya abierto. */
export async function openProjectTools(store: SceneStore, projectId: string) {
  const server = createTektonMcpServer(store)
  const client = new Client({ name: 'tekton-chat', version: '1.0.0' })
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair()
  await server.connect(serverSide)
  await client.connect(clientSide)
  const close = () => client.close()

  const opened = await client.callTool({ name: 'load_scene', arguments: { id: projectId } })
  if (opened.isError) {
    await close()
    throw new Error(`No se pudo abrir el proyecto ${projectId}`)
  }

  // La IA puede pedir varias acciones juntas y todas escriben la misma casa: van de a una y en orden.
  let queue: Promise<unknown> = Promise.resolve()
  const callTool = (call: ToolCall) => {
    const result = queue.then(() => client.callTool(call))
    queue = result.catch(() => undefined)
    return result
  }

  const { tools } = await client.listTools()
  const allowed = tools.filter(({ name }) => name in CHAT_TOOLS)
  return {
    names: allowed.map(({ name }) => name),
    // Los datos llegan en vivo y sin validar por la API: los valida el servidor MCP antes de ejecutar.
    tools: mcpTools(allowed, { callTool } as McpBridge, { eager_input_streaming: true }),
    close,
  }
}
