import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { resolveDataDir } from '@tekton/storage'

/** Dónde vive la clave de la persona. Nunca vuelve al navegador ni entra en un proyecto exportado. */
export interface KeyStore {
  read(): Promise<string | null>
  write(key: string): Promise<void>
  clear(): Promise<void>
}

export function createFileKeyStore(dataDir = resolveDataDir()): KeyStore {
  const file = join(dataDir, 'anthropic.key')
  return {
    async read() {
      try {
        return (await readFile(file, 'utf8')).trim() || null
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null
        throw error
      }
    },
    async write(key) {
      await mkdir(dirname(file), { recursive: true })
      // En Linux y macOS, solo la lee el dueño; en Windows hereda los permisos de la carpeta del usuario.
      await writeFile(file, key, { encoding: 'utf8', mode: 0o600 })
    },
    clear: () => rm(file, { force: true }),
  }
}
