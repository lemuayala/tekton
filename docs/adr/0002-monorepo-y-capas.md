# ADR 0002 · Monorepo por capas

**Estado:** aceptada · 2026-12-23

## Decisión

pnpm + Turborepo, con dependencias en un solo sentido:

| Paquete                | Qué es                                      | Puede importar                     |
| ---------------------- | ------------------------------------------- | ---------------------------------- |
| `packages/domain`      | Reglas puras: lote, orientación, sol, fases | solo zod                           |
| `packages/scene`       | Lee y cambia el lote en la escena; sol      | domain, zod                        |
| `packages/storage`     | Puerto `SceneStore`, SQLite y avisos        | el contrato de `@pascal-app/mcp`   |
| `packages/mcp`         | Servidor MCP: Pascal + herramientas propias | scene, storage, `@pascal-app/mcp`  |
| `packages/assistant`   | Chat con Claude: clave, charla y acciones   | domain, mcp, storage, SDK          |
| `packages/ui`          | Tokens y componentes sobre Glass UI         | React, Glass UI. No conoce Pascal  |
| `packages/pascal-host` | Arranque, paneles, español e íconos         | domain, scene, ui, `@pascal-app/*` |
| `apps/web`             | Une todo: rutas, API y pantallas            | todos                              |

Biome impide que `domain` importe React, Three o Pascal.

## Por qué

El dominio se prueba sin navegador, y cambiar el almacén (SQLite → nube) o la versión de Pascal toca un solo paquete.
