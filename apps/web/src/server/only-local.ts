import { isLocalRequest } from '@tekton/mcp/local-request'

/** Las casas, la clave y el chat son de esta computadora: ni otro equipo ni otra página web pueden usarlos. */
export function onlyLocal(request: Request): Response | null {
  return isLocalRequest(request) ? null : Response.json({ error: 'forbidden' }, { status: 403 })
}
