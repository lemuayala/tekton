import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { type SceneStore, SceneVersionConflictError } from './index'
import { createLocalSceneStore, resolveDataDir } from './local-store'

const emptyGraph = { nodes: {}, rootNodeIds: [] }

describe('createLocalSceneStore', () => {
  let dir: string
  let store: SceneStore

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'tekton-store-'))
    store = createLocalSceneStore({ dataDir: dir })
  })

  afterEach(() => {
    ;(store as { close?: () => void }).close?.()
    rmSync(dir, { recursive: true, force: true })
  })

  it('guarda y vuelve a leer una escena', async () => {
    const meta = await store.save({ name: 'Mi casa', graph: emptyGraph })
    const loaded = await store.load(meta.id)
    expect(loaded?.name).toBe('Mi casa')
    expect(loaded?.graph).toEqual(emptyGraph)
  })

  it('lista las escenas guardadas', async () => {
    await store.save({ name: 'A', graph: emptyGraph })
    await store.save({ name: 'B', graph: emptyGraph })
    const names = (await store.list()).map((s) => s.name).sort()
    expect(names).toEqual(['A', 'B'])
  })

  it('rechaza guardar sobre una versión vieja (dos pestañas a la vez)', async () => {
    const first = await store.save({ name: 'Casa', graph: emptyGraph, saveMode: 'checkpoint' })
    await store.save({
      id: first.id,
      name: 'Casa',
      graph: emptyGraph,
      expectedVersion: first.version,
      saveMode: 'checkpoint',
    })
    await expect(
      store.save({
        id: first.id,
        name: 'Casa',
        graph: emptyGraph,
        expectedVersion: first.version,
        saveMode: 'checkpoint',
      }),
    ).rejects.toBeInstanceOf(SceneVersionConflictError)
  })

  it('devuelve null para una escena que no existe', async () => {
    expect(await store.load('no-existe')).toBeNull()
  })
})

describe('resolveDataDir', () => {
  it('respeta TEKTON_DATA_DIR', () => {
    expect(resolveDataDir({ TEKTON_DATA_DIR: '/datos' })).toBe('/datos')
  })
})
