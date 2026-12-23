import type { ProjectGraph } from '@tekton/domain'
import type { ProjectSource, ProjectSummary } from '@/projects/source'

/**
 * Edición web: las casas viven en IndexedDB, en el navegador de cada persona. Nada se manda a un servidor.
 */
const DATABASE = 'tekton'
const STORE = 'projects'
const CHANNEL = 'tekton-projects'

interface StoredProject extends ProjectSummary {
  version: number
  graph: ProjectGraph | null
}

const result = <T>(request: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })

function openDatabase(): Promise<IDBDatabase> {
  const request = indexedDB.open(DATABASE, 1)
  request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' })
  return result(request)
}

/** Corre `work` en una transacción y espera a que quede escrita de verdad en el disco. */
async function transact<T>(
  mode: IDBTransactionMode,
  work: (store: IDBObjectStore) => Promise<T>,
): Promise<T> {
  const database = await openDatabase()
  try {
    const transaction = database.transaction(STORE, mode)
    const written = new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve()
      transaction.onabort = () => reject(transaction.error ?? new Error('No se pudo guardar'))
    })
    const [value] = await Promise.all([work(transaction.objectStore(STORE)), written])
    return value
  } finally {
    database.close()
  }
}

const read = (store: IDBObjectStore, id: string) =>
  result(store.get(id) as IDBRequest<StoredProject | undefined>)

export async function listProjects(): Promise<ProjectSummary[]> {
  const projects = await transact('readonly', (store) =>
    result(store.getAll() as IDBRequest<StoredProject[]>),
  )
  return projects
    .map(({ id, name, updatedAt }) => ({ id, name, updatedAt }))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

export async function createProject(name: string, graph: ProjectGraph | null = null): Promise<string> {
  // Pide que el navegador no borre las casas si le falta espacio. Si dice que no, igual se guardan.
  void navigator.storage?.persist?.().catch(() => false)
  const project: StoredProject = {
    id: crypto.randomUUID(),
    name,
    updatedAt: new Date().toISOString(),
    version: 1,
    graph,
  }
  await transact('readwrite', (store) => result(store.add(project)))
  return project.id
}

export const findProject = async (id: string): Promise<ProjectSummary | null> =>
  (await transact('readonly', (store) => read(store, id))) ?? null

export async function removeProject(id: string): Promise<void> {
  await transact('readwrite', (store) => result(store.delete(id)))
}

export function createBrowserSource(projectId: string): ProjectSource {
  const channel = () => new BroadcastChannel(CHANNEL)
  let version: number | null = null

  const load = async () => {
    const project = await transact('readonly', (store) => read(store, projectId))
    if (!project) throw new Error('Este proyecto no está en este navegador')
    return project
  }

  return {
    async load() {
      const project = await load()
      version = project.version
      return project.graph
    },

    async save(graph) {
      // Leer y escribir en la misma transacción: otra pestaña no puede meterse en el medio.
      version = await transact('readwrite', async (store) => {
        const project = await read(store, projectId)
        if (!project) throw new Error('Este proyecto ya no está en este navegador')
        if (version !== null && project.version !== version) throw new Error('Otra pestaña guardó antes')
        const next = { ...project, graph, version: project.version + 1, updatedAt: new Date().toISOString() }
        await result(store.put(next))
        return next.version
      })
      const sender = channel()
      sender.postMessage({ id: projectId })
      sender.close()
    },

    subscribe(apply) {
      const receiver = channel()
      receiver.onmessage = async (event: MessageEvent<{ id: string }>) => {
        if (event.data.id !== projectId || version === null) return
        try {
          const project = await load()
          if (!project.graph || project.version <= version) return
          version = project.version
          apply(project.graph)
        } catch (error) {
          console.error('[tekton] No se pudo traer el cambio de la otra pestaña', error)
        }
      }
      return () => receiver.close()
    },
  }
}
