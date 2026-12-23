# ADR 0005 · Chat dentro de la app con la clave de la persona

**Estado:** aceptada · 2026-12-23 · Completa la 0004

## Decisión

- **El chat usa la API de Claude con la clave de la persona** (`packages/assistant`, SDK oficial). MCP sigue para quien
  prefiera la IA que ya paga.
- **Las mismas acciones.** El chat se conecta en memoria al servidor MCP de Tekton: nada está escrito dos veces.
- **Lista cerrada de acciones** (`tools.ts`): solo el proyecto abierto. No abre, crea, vacía ni borra proyectos. Además
  abarata: las 97 acciones de Pascal ocupan unos 276 KB, que se pagarían en cada charla.
- **El recorrido lo maneja Tekton** (Messages API) y no un agente alojado: las acciones y la casa están en esta computadora.
- **La clave queda en la carpeta de datos local** (`anthropic.key`) y nunca vuelve al navegador. Las variables
  `ANTHROPIC_*` del entorno se ignoran, para no gastar de otra cuenta sin avisar.
- **La charla se guarda por proyecto** (`chats/<id>.json`), con sus fotos. "Chat nuevo" la borra.
- **El contrato** entre pantalla y servidor está en `packages/domain/src/chat.ts` y no nombra a ningún proveedor.
- **Solo local**, con el mismo control de `Host` y `Origin` que `/api/mcp`.

## Consecuencias

- Los mensajes, las fotos y la ubicación del lote van a Anthropic. Claude Opus 5.6 guarda los datos 30 días. La pantalla lo
  avisa, y las fotos viajan sin sus datos ocultos.
- La charla solo crece: la API rechaza un historial cambiado. Si se corta, se guarda hasta la última acción completa.
- Un pedido hace hasta 60 pasos. El gasto en pantalla es aproximado; el límite real se pone en la consola de Claude.
- Si Claude rechaza un pedido por seguridad, la API lo pasa sola a otro modelo (`fallbacks`).
- Sin resumen automático: una charla muy larga pide empezar otra.
- Las pruebas usan una IA simulada (`packages/assistant/testing`). Comprueban el recorrido, no la calidad de las respuestas.
- Para publicar Tekton en internet hay que guardar la clave cifrada y por usuario; cambian `KeyStore` y `ConversationStore`.
