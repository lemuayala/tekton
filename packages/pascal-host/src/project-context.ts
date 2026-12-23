import { createContext, useContext } from 'react'

export interface OpenProject {
  id: string
  name: string
  /** Si esta edición de Tekton tiene la IA (necesita el servidor local). */
  assistant: boolean
}

/** Los paneles los monta Pascal, que no les pasa datos: el proyecto abierto les llega por acá. */
const ProjectContext = createContext<OpenProject>({ id: '', name: '', assistant: false })

export const ProjectProvider = ProjectContext.Provider
export const useProject = (): OpenProject => useContext(ProjectContext)
