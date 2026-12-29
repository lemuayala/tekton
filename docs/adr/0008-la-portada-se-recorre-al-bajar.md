# ADR 0008 · Bajar la portada recorre la casa, sin otra dependencia

**Estado:** propuesta · 2026-12-24

## Contexto

La casa en 3D de la portada (ADR 0007) se podía girar, pero la página seguía quieta. Queremos que bajar la página sea una
película: entrar a la casa, ver pasar el día, levantar el techo, ver el plano y volver a armarla, y que subir la pase al
revés. Al final la casa queda libre para recorrerla.

## Decisión

- **Sin GSAP ni otra biblioteca de animación.** La página ya sabe cuánto se bajó y el motor ya dibuja la casa: falta un guion
  que una las dos cosas, y es una función pura de "cuánto bajé" a "cómo se ve" (`film/script.ts`). Subir la pasa al revés
  sin código extra, y las pruebas la recorren sin navegador: que la cámara no cruce paredes, que el reloj no vuelva atrás.
- **Un solo ciclo por página** (`scrub.ts`) lee la posición y mueve la película, los textos y las capturas. Persigue a la
  página con suavidad y se apaga cuando llega.
- **La película maneja la cámara, la hora y las piezas** (`showcase/stage.ts`: puerta, techo, muebles y paredes) sin pasar por
  React en cada cuadro. Con la casa libre, manda la persona.
- **El plano es una página común** acostada sobre el terreno con la misma cámara (`layDown`), así las letras quedan nítidas.
- **El 3D carga solo también en celulares** con placa de video, buena conexión, sin ahorro de datos y con 4 GB o más.
  Antes de mostrarse dibuja escondido las tomas principales, para que la primera pasada no se trabe.
- **Mientras carga, o sin 3D, pasan fotos** de los mismos momentos (`film/stills.ts`). Con menos movimiento pedido, no hay
  película: queda la foto y la casa para girarla.
- **El 3D nunca tira la página.** Si falla, si el teléfono le quita la placa de video o si la visita anterior se cayó con el
  3D a la vista, quedan las fotos (`film/rescue.tsx`, `device.ts`). En pantallas táctiles dibuja con la calidad liviana.
- **En el teléfono dibuja con WebGL**, no con WebGPU (`borrow-viewer.ts`): en el iPhone, WebGPU junta memoria hasta que se
  cierra la página. En el resto manda lo que elija Pascal.

## Consecuencias

- La portada es mucho más larga: el botón "Ir directo a la casa en 3D" saltea la película.
- Pascal junta en una sola pieza las cosas repetidas; para poder moverlas por separado, en la portada no las junta
  (`nodes.ts`). Dibuja más piezas por cuadro.
- Si cambia la casa de muestra, hay que repasar el guion, el plano y las fotos. Las pruebas avisan si la cámara choca.
