# ADR 0007 · La casa de la portada se dibuja con el mismo motor

**Estado:** propuesta · 2026-12-24

## Contexto

La portada mostraba fotos de la casa de muestra. Queremos que la visita pueda girarla, acercarse y mover el sol, sin un
segundo motor 3D que mantener y sin hacer pesada la primera pantalla.

## Decisión

- **El visor de Pascal, sin el editor.** `@tekton/pascal-host/showcase` es otra puerta de entrada: usa `@pascal-app/viewer`
  y las piezas de solo mirar (`@pascal-app/nodes/render`). No pasa por `src/index.ts`, que trae el editor entero.
- **La foto primero.** El 3D se pide después de que carga la página, y arranca solo donde hay placa de video, sin ahorro
  de datos y sin pedido de menos movimiento (los celulares, desde el ADR 0008). En el resto hay un botón. Si no hay 3D, queda la foto.
- **El 3D aparece calzado sobre la foto:** `house.ts` guarda la cámara con la que se sacó.
- **El dedo recorre la página.** De costado gira la casa; para arriba y para abajo, baja la portada. La rueda no acerca.
- **Quieto, no gasta:** el dibujo se frena cuando nada cambia o cuando la casa sale de la pantalla.

## Consecuencias

- Pascal tiene una sola escena, un solo registro de piezas y unas solas preferencias por página, y se pasa de la portada al
  editor sin recargar. Por eso la portada carga la casa en modo solo lectura, la descarga al irse, no guarda preferencias
  (`borrow-viewer.ts`) y el editor reemplaza las piezas de mirar por las suyas (`nodes.ts`).
- Pascal dibuja siempre el sol de hoy: la portada arranca a la hora que tiene la misma luz que la foto (`photo-hour.ts`), así
  que en invierno muestra una hora más temprana.
