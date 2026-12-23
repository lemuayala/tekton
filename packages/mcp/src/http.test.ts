import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  createLocalSceneStore,
  defaultSceneGraph,
  type ObservableSceneStore,
  observeScenes,
} from '@tekton/storage'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createMcpHttpHandler } from './index'

const URL_ = 'http://localhost:3100/api/mcp'

/** Cliente MCP mínimo por HTTP: prueba el protocolo de verdad, no las funciones sueltas. */
function client(handle: (r: Request) => Promise<Response>) {
  let session: string | null = null
  let nextId = 1
  const send = async (method: string, params: object, notification = false) => {
    const response = await handle(
      new Request(URL_, {
        method: 'POST',
        headers: {
          host: 'localhost:3100',
          'content-type': 'application/json',
          accept: 'application/json, text/event-stream',
          ...(session ? { 'mcp-session-id': session } : {}),
        },
        body: JSON.stringify({ jsonrpc: '2.0', method, params, ...(notification ? {} : { id: nextId++ }) }),
      }),
    )
    session ??= response.headers.get('mcp-session-id')
    if (notification) return null
    const text = await response.text()
    const data = text.split('\n').findLast((l) => l.startsWith('data: {'))
    return JSON.parse(data ? data.slice(6) : text).result
  }
  return {
    async connect() {
      const info = await send('initialize', {
        protocolVersion: '2025-06-18',
        capabilities: {},
        clientInfo: { name: 'prueba', version: '1' },
      })
      await send('notifications/initialized', {}, true)
      return info
    },
    tools: async () => (await send('tools/list', {})).tools.map((t: { name: string }) => t.name) as string[],
    async call(name: string, args: object = {}) {
      const result = await send('tools/call', { name, arguments: args })
      return { isError: Boolean(result.isError), data: JSON.parse(result.content[0].text) }
    },
  }
}

describe('MCP de Tekton por HTTP', () => {
  let dir: string
  let store: ObservableSceneStore
  let handle: ReturnType<typeof createMcpHttpHandler>

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'tekton-mcp-'))
    store = observeScenes(createLocalSceneStore({ dataDir: dir }))
    handle = createMcpHttpHandler(store)
  })

  afterEach(() => {
    ;(store as { close?: () => void }).close?.()
    rmSync(dir, { recursive: true, force: true })
  })

  it('ofrece las herramientas de Pascal y las de Tekton, con instrucciones', async () => {
    const ai = client(handle)
    expect((await ai.connect()).instructions).toContain('Tekton')
    expect(await ai.tools()).toEqual(
      expect.arrayContaining(['load_scene', 'create_room', 'get_lot', 'set_lot', 'analyze_sun']),
    )
  })

  it('carga el lote, calcula el sol y construye; todo queda guardado y avisado', async () => {
    const ai = client(handle)
    await ai.connect()
    const { data: project } = await ai.call('create_project', { name: 'Casa' })
    const versions: number[] = []
    store.subscribe(project.id, (c) => versions.push(c.version))

    expect((await ai.call('analyze_sun')).data.code).toBe('lot_incomplete')
    const lot = await ai.call('set_lot', {
      location: { lat: -24.2, lng: -65.3 },
      frontageM: 12,
      depthM: 30,
      frontBearingDeg: 0,
    })
    expect(lot.data.lot).toMatchObject({ frontageM: 12, depthM: 30, areaM2: 360, missing: [] })
    expect((await ai.call('analyze_sun')).data.facades[0]).toMatchObject({
      side: 'Frente',
      cardinal: 'Norte',
    })

    const room = await ai.call('create_room', {
      name: 'Living',
      polygon: [
        [0, 0],
        [5, 0],
        [5, 4],
        [0, 4],
      ],
    })
    expect(room.isError, JSON.stringify(room.data)).toBe(false)
    const stored = await store.load(project.id)
    const types = Object.values(stored?.graph.nodes ?? {}).map((n) => (n as { type: string }).type)
    expect(types.filter((t) => t === 'wall')).toHaveLength(4)
    expect(versions.at(-1)).toBe(stored?.version)
  })

  it('si la persona editó en el medio, la IA sigue sobre esa versión sin pisarla', async () => {
    const ai = client(handle)
    await ai.connect()
    const { data: project } = await ai.call('create_project', { name: 'Casa' })
    const scene = await store.load(project.id)
    if (!scene) throw new Error('sin escena')
    const nodes = structuredClone(scene.graph.nodes) as Record<string, { type: string; setbacks?: object }>
    const site = Object.values(nodes).find((n) => n.type === 'site')
    if (site) site.setbacks = { front: 3, rear: 0, side: 0 }
    await store.save({
      id: scene.id,
      name: scene.name,
      graph: { ...scene.graph, nodes } as never,
      expectedVersion: scene.version,
    })

    const changed = await ai.call('set_lot', { frontageM: 10, depthM: 20 })
    expect(changed.isError).toBe(false)
    expect(changed.data.lot).toMatchObject({ frontageM: 10, setbacks: { front: 3 } })
  })

  it('rechaza pedidos de una página ajena y sesiones vencidas', async () => {
    const post = (headers: Record<string, string>) =>
      handle(
        new Request(URL_, { method: 'POST', headers: { host: 'localhost:3100', ...headers }, body: '{}' }),
      )
    expect((await post({ origin: 'https://malo.example' })).status).toBe(403)
    expect((await post({ host: 'malo.example' })).status).toBe(403)
    expect((await post({ 'mcp-session-id': 'vieja' })).status).toBe(404)
  })

  it('cada conexión tiene su propia escena: dos proyectos a la vez no se mezclan', async () => {
    const project = async (name: string) => {
      const { id } = await store.save({ name, graph: defaultSceneGraph() })
      const ai = client(handle)
      await ai.connect()
      await ai.call('load_scene', { id })
      return { id, ai }
    }
    const a = await project('Casa A')
    const b = await project('Casa B')
    await a.ai.call('create_room', {
      name: 'Living de A',
      polygon: [
        [0, 0],
        [4, 0],
        [4, 4],
        [0, 4],
      ],
    })
    await b.ai.call('set_lot', { frontageM: 9, depthM: 20 })

    const text = async (id: string) => JSON.stringify((await store.load(id))?.graph)
    expect(await text(a.id)).toContain('Living de A')
    expect(await text(b.id)).not.toContain('Living de A')
    expect((await a.ai.call('get_lot')).data.frontageM).toBe(30)
    expect(JSON.stringify(defaultSceneGraph())).not.toContain('Living de A')
  })
})
