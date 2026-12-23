import { homedir } from 'node:os'
import { join } from 'node:path'
import type { SceneStore } from '@pascal-app/mcp/storage'
import { SqliteSceneStore } from '@pascal-app/mcp/storage'

export interface LocalSceneStoreOptions {
  /** Carpeta de datos. Por defecto `TEKTON_DATA_DIR` o `~/.tekton/data`. */
  dataDir?: string
  /** Tamaño máximo de una escena en bytes (por defecto el de Pascal: 10 MB). */
  maxSceneBytes?: number
}

/** Carpeta donde vive la base local. Separada de la de Pascal (`~/.pascal`) para no mezclar proyectos. */
export function resolveDataDir(env: NodeJS.ProcessEnv = process.env): string {
  return env.TEKTON_DATA_DIR ?? join(homedir(), '.tekton', 'data')
}

/** Adaptador local: el almacén SQLite de Pascal (driver `node:sqlite`, modo WAL, control de versiones). */
export function createLocalSceneStore(opts: LocalSceneStoreOptions = {}): SceneStore {
  const dataDir = opts.dataDir ?? resolveDataDir()
  return new SqliteSceneStore({
    databasePath: join(dataDir, 'tekton.db'),
    ...(opts.maxSceneBytes === undefined ? {} : { maxSceneBytes: opts.maxSceneBytes }),
  })
}
