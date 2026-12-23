import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createLocalSceneStore, type SceneStore } from '@tekton/storage'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { CreateSceneInput, createSceneService, SaveSceneInput, type SceneService } from './scene-service'

describe('scene service', () => {
  let dir: string
  let store: SceneStore
  let service: SceneService

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'tekton-web-'))
    store = createLocalSceneStore({ dataDir: dir })
    service = createSceneService(store)
  })

  afterEach(() => {
    ;(store as { close?: () => void }).close?.()
    rmSync(dir, { recursive: true, force: true })
  })

  it('crea un proyecto con lote, edificio y planta baja, y lo encuentra en la lista', async () => {
    const meta = await service.create({ name: 'Mi casa' })
    expect((await service.list()).map((s) => s.id)).toContain(meta.id)
    const nodes = Object.values((await service.load(meta.id))?.graph.nodes ?? {})
    expect(nodes.map((n) => (n as { type: string }).type).sort()).toEqual(['building', 'level', 'site'])
  })

  it('responde not_found al guardar un proyecto inexistente', async () => {
    const result = await service.save('nada', { name: 'x', graph: { nodes: {}, rootNodeIds: [] } })
    expect(result).toEqual({ ok: false, error: 'not_found' })
  })

  it('valida la entrada', () => {
    expect(CreateSceneInput.safeParse({ name: '   ' }).success).toBe(false)
    expect(SaveSceneInput.safeParse({ name: 'a', graph: { nodes: [] } }).success).toBe(false)
  })
})
