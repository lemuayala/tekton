# Tekton — guía para trabajar en el repo

App para que el dueño de un lote diseñe su casa, aprenda y le lleve una maqueta a su arquitecto. Textos en español
rioplatense. Modo oscuro primero.

## Antes de tocar código

- Grafo de conocimiento **solo local** (`graphify-out/` está en `.gitignore`):
  `C:/Users/Lemuel/.graphify-venv/Scripts/python.exe -m graphify query "<pregunta>" --budget 800`.
  Si `hook install` agrega una línea a `.gitattributes`, revertirla.
- Node portable en esta PC: `export PATH="$HOME/tools/nodejs-22:$PATH" COREPACK_HOME="$HOME/tools/corepack"` y `pnpm …` (corepack ya usa la versión fijada).
- Decisiones en `docs/adr/`. Una decisión transversal nueva lleva su ADR.

## Reglas

- Capas en `docs/adr/0002`. `domain` es puro. Solo `packages/pascal-host` importa `@pascal-app/editor`.
- Lo que cambia el lote o calcula el sol va en `packages/scene`: lo usan el panel y la herramienta MCP.
- Lo que una IA conectada debe saber para relevar un lote va en `packages/mcp/src/guide.ts` (herramienta y prompt), sin datos
  de personas reales. El servidor de desarrollo no recarga `packages/mcp` ni `packages/scene` para el MCP: reiniciarlo.
- Hay dos ediciones (ADR 0006): `src/editions/{local,web}`. La web se publica en Vercel y no puede importar `src/server`: una
  ruta nueva del servidor se llama `route.local.ts` y empieza con `onlyLocal`. Si Pascal suma un servidor de afuera, va en
  `apps/web/security-headers.ts`.
- El chat (`packages/assistant`, ADR 0005) solo puede usar las acciones de `tools.ts`: una herramienta nueva para el chat se
  suma ahí con su texto. Nunca probar con una clave real: `testing/fake-claude.ts` imita la API.
- Pascal apoya un muro sobre toda losa que toque, y estira 6 cm las losas hacia los muros: un terreno dibujado junto a un
  muro va a 8 cm (`WALL_GAP_M` en `surroundings.ts`), o el muro y los techos suben con él.
- Versiones exactas, alineadas con las que usa Pascal (`three` 0.187.0, no 0.188). Dependencia nueva: justificarla.
- Nunca copiar al repo íconos, texturas, modelos ni sonidos de Pascal: no tienen licencia (ADR 0001).
- `es.generated.json` no se edita a mano: el vocabulario se corrige en `src/i18n/es-ar.ts` y se corre `pnpm i18n`.
- Commits y PR solo a nombre de Lemuel (`lemuayala`, lemuayala@gmail.com): sin una IA como autora ni coautora y sin líneas
  de "generado con".
- La portada dibuja con `@tekton/pascal-host/showcase` (ADR 0007), que no trae el editor: no importar desde ahí nada de
  `@pascal-app/editor` ni de `@pascal-app/nodes` a secas, o la portada baja el editor entero.
- Lo que se mueve al bajar la portada sale de `landing/film/script.ts` y del ciclo de `landing/scrub.ts` (ADR 0008): no
  sumar bibliotecas de animación ni otros oyentes de `scroll`.
- Antes de cerrar un cambio: `pnpm verify` (Biome, tipos, pruebas, build y e2e).

## Lo aprendido

- **El iPhone usa siempre WebKit**, aunque diga Chrome: le faltan funciones que TypeScript da por seguras
  (`requestIdleCallback`), y un error en un efecto de React tira la página entera. Lo cubre `e2e/tests/iphone.spec.ts`.
- Donde `navigator` no tiene `gpu` (Safari viejo, Firefox), Pascal pinta el cielo encima de la casa y se ve solo cielo; lo
  mismo con `disablePostFx`. La portada lo esquiva en `showcase/borrow-viewer.ts`; en el editor falta revisarlo.
- **Leer el Pascal instalado** (`packages/pascal-host/node_modules/@pascal-app/*`), no el `main` de GitHub: difieren.
- Pascal compila solo 72 de ~3.960 textos en español; el resto viaja en el `.po` como "fuzzy".
- El catálogo de idioma se registra **antes** de montar el editor; si llega en el medio, se pierde.
- El editor avisa el estado del guardado con `onSaveStatusChange`; no llevarlo aparte.
- En e2e hay dos trampas en la escena 3D: el lienzo nace de 300×150 (`scenePoint` espera su tamaño final) y Pascal
  ignora el puntero mientras la cámara se mueve (`hoverScene` espera el cursor de la grilla). Nada de pausas fijas.
- El sol que dibuja Pascal usa siempre la fecha de hoy (`daylight-atmosphere`); las horas de sol las calcula `packages/scene`.
- Para tocar una casa abierta sin navegador: `node scripts/mcp.mjs` (`docs/conectar-ia.md`). En Git Bash, los datos con
  acentos van en un archivo: por argumento llegan rotos.
- `applySceneGraphToEditor` dispara el autoguardado: `PascalEditor` lo saltea si la escena es la misma que llegó de afuera.
- `useEffect(() => el.scrollIntoView())` rompe la página en Edge y Chrome nuevos: devuelve una promesa y React la toma como
  función de limpieza. Usar llaves.
- Pascal exporta IFC aunque su README diga que solo importa.
- El CI no tiene placa de video: a 1440×900 dibujaba 0,6 cuadros por segundo y Pascal no atendía el mouse. Más plazo no lo
  arregla; menos píxeles y sin sombras sí (`lightScene` en `e2e/playwright.config.ts`).
- `new SceneBridge()` usa la escena del editor, que es una por proceso: en el servidor mezclaba proyectos. Usar siempre
  `createIsolatedBridge()` (`packages/storage`). Por eso `@pascal-app/core` es externo en `next.config.ts`: una sola copia.
