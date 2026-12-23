# ADR 0004 · IA por MCP y una sola escena en vivo

**Estado:** aceptada · 2026-12-23

## Decisión

- **Una sola escena.** "Mi lote", "Diseñar", "Sol" y "Llevar" son paneles del editor de Pascal sobre la misma escena 3D, no
  páginas. El paso va en la dirección (`?paso=sol`).
- **La IA entra por MCP**, en `/api/mcp`, dentro del mismo proceso que la app. Usa las herramientas de Pascal tal cual y suma
  solo lo que Pascal no tiene: `get_lot`, `set_lot` y `analyze_sun`.
- **Una sola lógica para la persona y la IA.** El panel y la herramienta llaman a la misma función de `packages/scene`.
- **Avisos por Server-Sent Events.** El servidor manda solo el número de versión; el editor trae la escena si es más nueva.
- **Una escena por conexión.** Cada sesión trabaja en una escena separada de Pascal (`openDetachedScene`): dos IA en dos
  proyectos no se mezclan.
- **Conflictos.** Cada guardado lleva la versión que conocía. La IA relee la escena antes de cada herramienta. Si aun así
  chocan, queda la versión guardada primero y el editor la muestra.
- **Solo local.** `/api/mcp` rechaza un `Host` u `Origin` que no sea de esta computadora (DNS rebinding).

## Por qué

- MCP sirve para cualquier IA y no obliga a pagar una API ni a guardar claves.
- SSE alcanza: los avisos van en un solo sentido y el navegador se reconecta solo. WebSocket pediría otro servidor.
- Pascal ya guarda el lote, el norte y la ubicación en su nodo `site`: no duplicamos esos datos.

## Consecuencias

- Los avisos viven en la memoria del proceso. Con más de una instancia (nube) hay que pasarlos por el almacén y sumar
  usuarios y permisos al MCP; cambia `observeScenes` y la puerta de entrada, no los paneles ni las herramientas.
- Dos personas (o dos pestañas) editando a la vez no está resuelto: solo se avisan los cambios de la IA. La segunda en guardar
  recibe un conflicto y tiene que recargar.
