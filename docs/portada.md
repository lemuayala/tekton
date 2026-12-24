# Las fotos de la portada

Son capturas reales de la app con una casa inventada. Nunca se usan casas, lotes ni fotos de personas reales.

1. Correr la edición web en desarrollo y abrir [`casa-de-muestra.tekton.json`](../apps/web/src/editions/web/landing/casa-de-muestra.tekton.json) con
   "Abrir una copia".
2. Ventana de 1440×900 al doble de resolución (2880×1800). Cerrar la ayuda de navegación.
3. Elegir el paso, la hora y la vista. La del comienzo es a las 19:48, sin paneles y con el nivel "Techo" elegido.
4. Guardar en `apps/web/src/editions/web/landing/images` en WebP, en dos anchos: el original y `-1200` (`-800` la del
   celular). La página declara los dos y el navegador baja el que necesita.

Las de la película (`toma-*.webp`) son cuadros del 3D sin textos, una serie apaisada y otra parada. Se ven mientras carga y
donde no hay 3D. `film/stills.ts` dice de qué momento es cada una: si cambia el guion en ese momento, hay que volver a
sacarlas.

`compartir.jpg` (1200×630) es la imagen que muestran WhatsApp y las redes al pegar el enlace.

El optimizador de Next queda apagado: el editor pide sus íconos con `next/image`, los nuestros son SVG y el optimizador
los rechaza, así que la barra de herramientas aparece con íconos rotos.
