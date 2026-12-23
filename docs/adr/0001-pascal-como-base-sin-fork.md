# ADR 0001 · Pascal Editor como base, sin fork

**Estado:** aceptada · 2026-12-23

## Contexto

Tekton necesita un editor 3D de casas (muros, aberturas, techos, terreno, sol) que además una IA pueda manejar.
Pascal Editor (MIT) ya lo resuelve y publica sus piezas en npm.

## Decisión

Usar `@pascal-app/*` **1.1.6 exacta** desde npm. Lo propio entra como plugins y paneles. `packages/pascal-host` es la
única puerta: ninguna otra parte importa el editor directo.

## Consecuencias

- Las mejoras de Pascal llegan actualizando la versión, a mano y con las pruebas en verde.
- Se lee siempre el código **instalado**, no el `main` de su repo: difieren (por ejemplo `onSave` y `onSaveSerialized`).
- Se publica como TypeScript fuente: Next lo transpila y los paquetes que lo importan usan `tsconfig.pascal.json`.
- Si algo no se puede hacer desde afuera: primero un PR a Pascal, mientras tanto `pnpm patch`, y el fork al final.

## Licencias de recursos

El código es MIT, pero sus **íconos, texturas, modelos y sonidos no tienen licencia para redistribuir** (`ASSETS.md`
de su repo). No se copian acá: los íconos son de Lucide, servidos con los mismos nombres en `/icons/*`, y los
modelos y texturas se bajan de su CDN público, que es el comportamiento por defecto. Antes de publicar Tekton en
internet hay que resolver ese punto.
