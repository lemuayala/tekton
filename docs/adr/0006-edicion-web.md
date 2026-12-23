# ADR 0006 · Una edición para internet, sin servidor de datos

**Estado:** aceptada · 2026-12-23

## Contexto

Tekton nació local: las casas, la clave de la IA y el chat viven en un servidor que solo atiende a la misma computadora.
En Vercel eso no sirve: no conserva archivos y todas las visitas compartirían los proyectos.

## Decisión

- **Dos ediciones del mismo código.** `src/editions/local` y `src/editions/web` cumplen el mismo contrato y se eligen al
  compilar con el alias `@edition/*`. Las rutas del servidor se llaman `*.local.ts` y la web ni las compila.
- **En la web, la casa vive en el navegador** (IndexedDB) detrás de `ProjectSource`, el mismo contrato que usa la local.
- **Sin cuentas, sin base de datos y sin variables secretas.** Lo que no está publicado no se puede filtrar.
- **Vercel compila siempre la web**, aunque falte `TEKTON_EDITION`.
- **La "Copia de Tekton"** (`packages/domain/src/project-copy.ts`) es el respaldo y el puente entre las dos ediciones.
- **Política de seguridad del navegador** (`security-headers.ts`) en las dos ediciones: solo se carga lo propio y el
  catálogo 3D. Sin `unsafe-eval`, para que una copia ajena no pueda correr código.

## Consecuencias

- La web no tiene IA. Pondría la clave de la persona en un sitio público o su casa en un servidor: queda para la local.
- Las casas no pasan solas de un dispositivo a otro, y se pierden si se borran los datos del navegador.
- El catálogo 3D sale de Pascal, su almacén, Google (decodificador) e Iconify: esos servicios ven la dirección IP de la visita.
- `script-src` permite scripts en línea, porque Next los usa para arrancar y las páginas son fijas.
- Next exige que las páginas terminen en `page.tsx` para generar sus tipos: por eso la edición se elige por alias y no
  con `page.local.tsx`.
- Para sumar cuentas alcanza con otra edición o con otro `ProjectSource`.
