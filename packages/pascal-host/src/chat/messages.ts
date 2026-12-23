import type { ChatErrorCode } from '@tekton/domain'

/** Qué pasó y qué puede hacer la persona. */
export const ERROR_TEXT: Record<ChatErrorCode, string> = {
  no_key: 'Falta cargar la clave de Claude.',
  invalid_key: 'Claude no aceptó la clave. Revisá que esté completa y que siga activa.',
  no_credit:
    'La cuenta de esa clave no tiene saldo o llegó a su límite de gasto. Se carga en la consola de Claude.',
  rate_limited: 'Claude recibió demasiados pedidos seguidos. Esperá un minuto y mandalo de nuevo.',
  too_large: 'La charla ya es muy larga para seguir. Empezá un chat nuevo: la casa queda como está.',
  too_many_photos: 'Hay demasiadas fotos en esta charla. Mandá menos o empezá un chat nuevo.',
  refused: 'Claude no quiso contestar este pedido. Probá decirlo de otra manera.',
  cut_off: 'La respuesta quedó cortada por ser muy larga. Pedile que siga.',
  step_limit: 'Frené porque ya hizo muchos pasos seguidos. Mirá cómo quedó y, si va bien, pedile que siga.',
  busy: 'Claude ya está trabajando en este proyecto, quizás en otra pestaña. Esperá a que termine.',
  unreachable: 'No se pudo hablar con Claude. Revisá internet y mandalo de nuevo.',
  stopped: 'Lo frenaste. Lo que ya estaba dibujado queda.',
  failed: 'Algo falló. Mandalo de nuevo; si sigue igual, reiniciá Tekton.',
}

/** Pedidos para arrancar, cuando la charla está vacía. */
export const STARTERS = [
  'Analizá el sol y decime dónde conviene el living, los dormitorios y el baño.',
  'Revisá lo que está dibujado y decime qué no cierra con las medidas del lote.',
] as const

export const formatCost = (usd: number) =>
  usd < 0.01 ? 'menos de US$ 0,01' : `US$ ${usd.toFixed(2).replace('.', ',')}`
