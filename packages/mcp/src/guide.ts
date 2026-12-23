/**
 * Cómo pasar fotos y medidas a la escena. La sirve una herramienta (la leen todos los programas) y también un prompt
 * (para los que muestran un menú). Texto corto: un modelo chico tiene que poder seguirlo.
 */
export const SURVEY_GUIDE = `# Relevar un lote desde fotos, croquis y mapa

Regla de oro: cada medida es DICHA (la dio la persona o está escrita), CALCULADA (sale de otras) o ESTIMADA (a ojo).
Si es estimada, ponelo en el nombre del elemento y decilo al final. Si dos datos se contradicen, preguntá.

## 1. Datos del lote
- Frente y fondo: de la persona o de las cotas del croquis. Son obligatorios: no los saques de una foto.
- Ubicación: coordenadas o captura del mapa. Para el sol alcanza con la localidad (0,1 grado casi no cambia nada).
- Las fotos mandadas por chat suelen perder el GPS. Pedí una captura de los datos de la foto (fecha, hora y mapa).

## 2. Hacia dónde mira el frente (frontBearingDeg)
Parado en el lote mirando a la calle: 0 norte, 90 este, 180 sur, 270 oeste. Buscá dos pruebas que coincidan:
- Mapa: si tiene brújula, primero mirá hacia dónde apunta el norte en la pantalla (el mapa puede estar girado).
- Sombra: con fecha y hora de una foto, sun_position da el rumbo del sol. La pared al sol mira hacia ese rumbo, con
  menos de 90 grados de diferencia. Una pared iluminada de costado (rasante) está casi a 90.
Si solo hay una prueba, cargala y avisá que falta confirmar. Si no hay ninguna, preguntá.

## 3. Ubicar cada foto
Antes de dibujar, anotá de cada foto desde dónde se sacó y qué lado muestra. Izquierda y derecha siempre son vistas
desde la calle: en una foto sacada desde el fondo están al revés.
En el plano de un lote nuevo, el frente está arriba (z negativo). Visto desde la calle, la derecha es x NEGATIVO.

## 4. Medir en una foto
Usá algo de tamaño conocido en el MISMO plano: puerta 2,05 de alto, bloque 0,19 x 0,39, ladrillo hueco 0,18 x 0,33.
Lo más cercano se ve más grande: no compares cosas a distinta distancia. Medí en dos fotos; si difieren más de 15 %, es
un dato para preguntar.

## 5. Dibujar, en este orden
1. load_scene (o create_project), get_lot, set_lot (también place: localidad, municipio, provincia, país). set_lawn si
   en las fotos hay pasto o yuyos: sin eso el suelo se ve gris.
2. set_surroundings: terrenos vecinos más altos o más bajos y sus muros. Mirá siempre si hay pendiente.
3. create_room por cada parte construida, con puertas y ventanas. El polígono va por el eje del muro: a la medida
   exterior restale un espesor. Un salón sin divisiones es un solo ambiente: no inventes paredes.
4. add_column para columnas. create_stair para escaleras. Si abajo queda hueco (una
   puerta, un depósito), apply_patch con fillToFloor false en la escalera y en cada uno de sus tramos.
5. create_roof. Losa plana: roofType "flat", con width, depth y center que incluyan los voladizos, y overhang 0.
6. add_pool para la pileta. Si responde insideLot false, revisá las medidas antes de seguir.
7. Obra sin carpinterías: una sola llamada a apply_patch con
   {"op":"update","id":"<puerta o ventana>","data":{"openingKind":"opening"}} por cada una.
8. Vigas: apply_patch con {"op":"create","parentId":"<planta baja>","node":{"object":"node","type":"beam","name":"Viga",
   "start":[x,z],"end":[x,z],"width":0.3,"depth":0.35,"topElevation":<alto del muro>}}.
9. paint para materiales. Piedra: "library:flooring-wallstone1". Hormigón: "library:concrete-raw". Revoque:
   "library:concrete-plaster". Pileta: "library:flooring-pooltiles". Una escalera lleva role "treads" y después
   "body". Las vigas no se pueden pintar: avisalo.

## 6. Controlar
- verify_scene. Sumá las cotas en cada dirección y compará con el lote: lo que no entra es un error tuyo o un dato mal.
- analyze_sun, y contá qué lado recibe más sol en invierno.
- Pedile a la persona que compare el 3D con sus fotos.

## 7. Contestar
Tres listas cortas: qué dibujaste, qué estimaste, y hasta tres preguntas, primero la que más cambia el dibujo.
Después corregí de a una cosa: no rehagas lo que ya está bien.
`
