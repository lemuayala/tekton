# ADR 0002 · Monorepo por capas

**Estado:** aceptada · 2026-12-23

## Decisión

pnpm + Turborepo, con dependencias en un solo sentido:

| Paquete                | Qué es                                       | Puede importar                    |
| ---------------------- | -------------------------------------------- | --------------------------------- |
| `packages/domain`      | Reglas puras: lote, orientación, fases       | solo zod                          |
| `packages/storage`     | Puerto `SceneStore` y adaptador SQLite       | el contrato de `@pascal-app/mcp`  |
| `packages/ui`          | Tokens y componentes sobre Glass UI          | React, Glass UI. No conoce Pascal |
| `packages/pascal-host` | Arranque, panel, español e íconos del editor | `@pascal-app/*`                   |
| `apps/web`             | Une todo: rutas, API y pantallas             | todos                             |

Biome impide que `domain` importe React, Three o Pascal.

## Por qué

El dominio se prueba sin navegador, y cambiar el almacén (SQLite → nube) o la versión de Pascal toca un solo paquete.
