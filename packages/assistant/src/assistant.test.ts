import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { ChatEvent } from '@tekton/domain'
import { createLocalSceneStore, defaultSceneGraph } from '@tekton/storage'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { startFakeClaude, TEST_KEY } from '../testing/fake-claude'
import { checkKey, createFileConversationStore, createFileKeyStore, runTurn } from './index'
import { openProjectTools } from './project-tools'
import { CHAT_TOOLS } from './tools'

const dataDir = mkdtempSync(join(tmpdir(), 'tekton-chat-'))
const scenes = createLocalSceneStore({ dataDir })
const conversations = createFileConversationStore(dataDir)
let claude: Awaited<ReturnType<typeof startFakeClaude>>

beforeAll(async () => {
  claude = await startFakeClaude()
})
afterAll(() => {
  claude.close()
  try {
    rmSync(dataDir, { recursive: true, force: true })
  } catch {
    // Windows no borra la base mientras SQLite la tiene abierta; es una carpeta temporal.
  }
})

const newProject = async () => (await scenes.save({ name: 'Prueba', graph: defaultSceneGraph() })).id

async function ask(projectId: string, text: string, opts: { apiKey?: string; signal?: AbortSignal } = {}) {
  const events: ChatEvent[] = []
  const turn = runTurn({
    apiKey: opts.apiKey ?? TEST_KEY,
    baseURL: claude.url,
    scenes,
    conversations,
    projectId,
    request: { text, images: [] },
    signal: opts.signal ?? new AbortController().signal,
  })
  for await (const event of turn) events.push(event)
  return events
}

const wallsOf = async (id: string) => {
  const nodes = Object.values((await scenes.load(id))?.graph.nodes ?? {}) as { type: string }[]
  return nodes.filter((n) => n.type === 'wall').length
}

describe('chat de Tekton', () => {
  it('construye en el proyecto abierto y sigue la charla sin cambiar lo anterior', async () => {
    const id = await newProject()
    const events = await ask(id, 'Haceme un living')
    expect(events).toContainEqual({ type: 'step', text: 'Primero dibujo el living' })
    expect(events).toContainEqual({ type: 'step', text: 'Dibujando un ambiente' })
    expect(events.at(-1)).toEqual({ type: 'done' })
    expect(await wallsOf(id)).toBe(4)

    const saved = await conversations.load(id)
    expect(saved.messages.map((m) => m.role)).toEqual(['user', 'assistant', 'user', 'assistant'])
    expect(saved.entries.at(-1)).toMatchObject({ role: 'assistant', text: 'Listo, ya está el living.' })
    expect(saved.costUsd).toBeGreaterThan(0)

    await ask(id, 'Gracias')
    const sent = claude.requests.at(-1)?.messages ?? []
    // Lo que se manda de nuevo es idéntico (también el razonamiento firmado); si no, la API lo rechaza.
    const plain = (value: unknown) => JSON.parse(JSON.stringify(value))
    expect(sent.slice(0, 4)).toMatchObject(plain(saved.messages))
  })

  it('hace en orden varias acciones pedidas juntas', async () => {
    const id = await newProject()
    await ask(id, 'Hacé dos cosas')
    const results = claude.requests.at(-1)?.messages.at(-1)?.content
    expect(results).toMatchObject([{ type: 'tool_result' }, { type: 'tool_result' }])
    expect(await wallsOf(id)).toBe(4)
  })

  it('da solo acciones que existen y ninguna que toque otros proyectos', async () => {
    const project = await openProjectTools(scenes, await newProject())
    expect([...project.names].sort()).toEqual(Object.keys(CHAT_TOOLS).sort())
    for (const name of ['load_scene', 'delete_scene', 'clear_scene', 'create_project', 'list_scenes']) {
      expect(project.names).not.toContain(name)
    }
    await project.close()
  })

  it.each([
    ['clave mala', 'Hola', 'sk-ant-otra', 'invalid_key'],
    ['sin saldo', 'sin saldo', TEST_KEY, 'no_credit'],
  ])('avisa: %s, y no guarda el mensaje', async (_name, text, apiKey, code) => {
    const id = await newProject()
    expect(await ask(id, text, { apiKey })).toContainEqual({ type: 'error', code, kept: false })
    expect((await conversations.load(id)).entries).toEqual([])
  })

  it('se puede frenar', async () => {
    const stop = new AbortController()
    setTimeout(() => stop.abort(), 300)
    const events = await ask(await newProject(), 'Andá despacio', { signal: stop.signal })
    expect(events).toContainEqual({ type: 'error', code: 'stopped', kept: false })
  })

  it('guarda, comprueba y borra la clave', async () => {
    const keys = createFileKeyStore(dataDir)
    expect(await keys.read()).toBeNull()
    await keys.write(TEST_KEY)
    expect(await keys.read()).toBe(TEST_KEY)
    expect(await checkKey(TEST_KEY, claude.url)).toBeNull()
    expect(await checkKey('sk-ant-otra', claude.url)).toBe('invalid_key')
    await keys.clear()
    expect(await keys.read()).toBeNull()
  })
})
