# Tekton

_τέκτων: el que construye._ Diseñá tu casa en tu propio terreno, aprendé lo básico de arquitectura en el camino y
llevale a tu arquitecto una maqueta que pueda abrir y corregir.

Proyecto personal, sin fines de lucro y de código abierto (MIT). El motor 3D es
[Pascal Editor](https://github.com/pascalorg/editor). No tiene relación con el Tekton de CI/CD (tekton.dev).

> Lo que diseñes acá es un anteproyecto para conversar. No reemplaza el cálculo ni la firma de un profesional.

## Estado

| Hito | Qué trae                                                 |         |
| ---- | -------------------------------------------------------- | ------- |
| M0   | Cimientos: editor 3D en español, guardado local, pruebas | listo   |
| M1   | Mi lote: ubicación, medidas, norte, terreno              | próximo |
| M2   | Lo construido y las fases de obra                        |         |
| M3   | Sol: fecha y horas de sol por ambiente                   |         |
| M4   | Diseñar con Claude                                       |         |
| M5   | Tarjetas para aprender                                   |         |
| M6   | Llevar al arquitecto: PDF, GLB, JSON                     |         |

## Correrlo

Hace falta Node 22.23.4+ o 24.22.1+ (Pascal no acepta el 25).

```sh
corepack pnpm install
corepack pnpm dev     # http://localhost:3100
```

| Comando                                  | Qué hace                                                         |
| ---------------------------------------- | ---------------------------------------------------------------- |
| `pnpm check`                             | Biome y tipos                                                    |
| `pnpm test`                              | Pruebas unitarias                                                |
| `pnpm e2e`                               | Punta a punta sobre el build de producción, con datos temporales |
| `pnpm --filter @tekton/pascal-host i18n` | Regenera el español al actualizar Pascal                         |

Los proyectos quedan en `~/.tekton/data`. Las decisiones de arquitectura están en [docs/adr](docs/adr).
