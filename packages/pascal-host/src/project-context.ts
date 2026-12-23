import { createContext, useContext } from 'react'

/** Los paneles los monta Pascal, que no les pasa datos: el proyecto abierto les llega por acá. */
const ProjectContext = createContext('')

export const ProjectProvider = ProjectContext.Provider
export const useProjectId = (): string => useContext(ProjectContext)
