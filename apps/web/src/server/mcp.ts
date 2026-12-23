import 'server-only'
import { createMcpHttpHandler } from '@tekton/mcp'
import { sceneStore } from './scene-store'

const globalForMcp = globalThis as { __tektonMcp?: ReturnType<typeof createMcpHttpHandler> }

/** Un solo manejador por proceso: guarda las sesiones abiertas de cada IA. */
export function mcpHandler() {
  globalForMcp.__tektonMcp ??= createMcpHttpHandler(sceneStore())
  return globalForMcp.__tektonMcp
}
