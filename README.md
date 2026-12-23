# Tekton

_τέκτων: el que construye._ Diseñá tu casa en tu propio terreno, aprendé lo básico de arquitectura en el camino y
llevale a tu arquitecto una maqueta que pueda abrir y corregir.

**Probala en el navegador:** https://tekton-ar.vercel.app (gratis y sin cuenta; tu casa queda en tu navegador).

![Una casa diseñada en Tekton al anochecer](apps/web/src/editions/web/landing/images/hero-1200.webp)

Proyecto personal, sin fines de lucro y de código abierto (MIT). El motor 3D es
[Pascal Editor](https://github.com/pascalorg/editor). No tiene relación con el Tekton de CI/CD (tekton.dev).

> Lo que diseñes acá es un anteproyecto para conversar. No reemplaza el cálculo ni la firma de un profesional.

## Estado

| Qué                                                                       |         |
| ------------------------------------------------------------------------- | ------- |
| Editor 3D en español, con guardado en tu computadora                      | listo   |
| Mi lote: ubicación, medidas, orientación, retiros y desnivel              | listo   |
| Sol: horas por lado y por zona del lote, en invierno y verano             | listo   |
| [Diseñar con una IA](docs/conectar-ia.md): construye en el editor abierto | listo   |
| Llevar al arquitecto: PDF, IFC y GLB                                      | listo   |
| Lo construido y las fases: existente, a demoler, nuevo                    | próximo |
| Horas de sol por ambiente                                                 |         |
| Tarjetas para aprender                                                    |         |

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
