import { readFile } from 'node:fs/promises'
import { createContext, runInContext } from 'node:vm'
import { describe, expect, it } from 'vitest'
import { transcoderFile } from './basis-transcoder'

interface TextureFile {
  isValid: () => boolean
  getWidth: () => number
  getLevels: () => number
  getHasAlpha: () => number
  close: () => void
  delete: () => void
}

/** Lo que `three` le pide al descompresor (ver KTX2Loader). */
interface Transcoder {
  initializeBasis: () => void
  KTX2File: new (data: Uint8Array) => TextureFile
}

const read = async (name: string) => {
  const file = await transcoderFile(name)
  if (!file) throw new Error(`Falta ${name}`)
  return file.body
}

/** `strings: false` es lo que hace la política de seguridad en el navegador. */
async function start(source: string, strings: boolean) {
  const wasmBinary = await read('basis_transcoder.wasm')
  const context = createContext(
    { WebAssembly, TextDecoder, Uint8Array, ArrayBuffer, console, setTimeout, performance, wasmBinary },
    { codeGeneration: { strings, wasm: true } },
  )
  runInContext(`self = globalThis; ${source}; result = BASIS({ wasmBinary })`, context)
  const transcoder = (await runInContext('result', context)) as Transcoder
  transcoder.initializeBasis()
  return (data: Uint8Array) => {
    const file = new transcoder.KTX2File(data)
    const answer = [file.isValid(), file.getWidth(), file.getLevels(), file.getHasAlpha()]
    file.close()
    file.delete()
    return answer
  }
}

describe('el descompresor de texturas', () => {
  it('contesta igual que el de three, sin armar funciones a partir de texto', async () => {
    const original = await readFile('node_modules/three/examples/jsm/libs/basis/basis_transcoder.js', 'utf8')
    await expect(start(original, false)).rejects.toThrow()
    const theirs = await start(original, true)
    const ours = await start(String(await read('basis_transcoder.js')), false)
    for (const data of [new Uint8Array(200), new Uint8Array(4000).fill(7), Uint8Array.of(171, 75, 84, 88)]) {
      expect(ours(data)).toEqual(theirs(data))
    }
  })

  it('no entrega otros archivos', async () => {
    expect(await transcoderFile('../README.md')).toBeNull()
  })
})
