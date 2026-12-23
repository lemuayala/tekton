# Conectar una IA a Tekton

Tekton le abre su motor 3D a una IA con [MCP](https://modelcontextprotocol.io). Vos le hablás a la IA, ella construye y
el cambio aparece en el editor que tenés abierto, sin recargar. No hace falta una clave de API: usás la IA que ya tenés.

¿Preferís no conectar nada? El paso **Tu IA** trae un chat con Claude. Ese sí pide una clave de API y se paga por uso
([cómo está hecho](adr/0005-chat-con-clave-propia.md)).

## 1. Conectar

En la app, **Tu IA → Usar la IA que ya tenés** tiene todo esto listo para copiar, con pedidos para tu proyecto.

Con la app andando (`corepack pnpm dev`), el servidor está en `http://localhost:3100/api/mcp`.

**Claude Code:**

```sh
claude mcp add --transport http tekton http://localhost:3100/api/mcp
```

**Otro programa con MCP:** agregá un servidor de tipo _HTTP_ (Streamable HTTP) con esa dirección. Tiene que correr en la
misma computadora: por seguridad, Tekton rechaza las conexiones de afuera y las que vienen de otras páginas web.

**Solo una terminal:** el repo trae un cliente mínimo, que además sirve para probar que todo anda.

```sh
node scripts/mcp.mjs                    # lista las herramientas
node scripts/mcp.mjs create_room        # explica una
node scripts/mcp.mjs --run pasos.json   # ejecuta varias, en orden
```

`pasos.json` es una lista de `[herramienta, datos]`:

```json
[
  ["load_scene", { "id": "ID_DEL_PROYECTO" }],
  [
    "set_lot",
    { "location": { "lat": -24.2, "lng": -65.3 }, "frontageM": 12, "depthM": 30, "frontBearingDeg": 180 }
  ],
  ["create_room", { "name": "Living", "polygon": [[-4, -3], [3, -3], [3, 3], [-4, 3]] }],
  ["analyze_sun"]
]
```

El id es lo que sigue a `/proyecto/` en la dirección del navegador.

## 2. Qué mandarle

| Dato                                | Cómo conseguirlo                                                                        | Para qué                      |
| ----------------------------------- | --------------------------------------------------------------------------------------- | ----------------------------- |
| **Ubicación**                       | Google Maps, clic derecho sobre el lote: los dos números de arriba                      | Recorrido del sol             |
| **Hacia dónde mira el frente**      | Brújula del celular, parado en el lote mirando a la calle. O captura del mapa satelital | De qué lado entra la luz      |
| **Frente y fondo en metros**        | Escritura, plano de mensura o cinta                                                     | Tamaño del lote               |
| **Lo construido**                   | Largo, ancho y alto de cada parte, y su distancia a dos medianeras                      | Ubicarlo y calcular su sombra |
| **Plano o croquis con cotas**       | Foto de frente, sin sombras. A mano alzada sirve si tiene medidas                       | Dibujar los muros             |
| **Fotos**                           | Desde la calle, desde el fondo y desde cada esquina, y decí desde dónde es cada una     | Aberturas, estado, vecinos    |
| **Vecinos, árboles y cerros altos** | Altura aproximada y de qué lado están                                                   | Sombras                       |
| **Retiros**                         | Obras Particulares de tu municipio                                                      | Dónde se puede construir      |

WhatsApp les borra a las fotos la ubicación y la orientación. Mandalas como _documento_ o pasalas por cable o por la nube.

Una foto sola no da medidas confiables: la IA tiene que usar tus cotas y avisarte cuando estima.

Los proyectos se guardan en tu computadora, pero lo que le mandás a una IA (fotos y ubicación incluidas) lo recibe su
proveedor.

## 3. Pedidos para empezar

> Cargá mi proyecto "Mi casa". El lote está en (coordenadas), mide 12 × 30 y el frente mira al sur. ¿Dónde conviene el
> living para aprovechar el sol de invierno?

> Te paso el plano de lo que ya está construido. Dibujalo con las cotas escritas y decime qué tuviste que estimar.

> Leé la guía de Tekton y dibujá mi lote con estas fotos, el croquis y la captura del mapa. Mide 15 × 20. Al final decime
> qué estimaste y qué te falta saber.

El primer dibujo es un borrador. Después se corrige hablando: "la pileta va 2 metros más atrás", "ese muro es de piedra".

## Herramientas

Las de Tekton:

| Herramienta        | Qué hace                                                                                                  |
| ------------------ | --------------------------------------------------------------------------------------------------------- |
| `get_guide`        | Cómo pasar fotos, croquis y mapa al 3D: orientar, medir, orden de trabajo y qué preguntar                 |
| `get_lot`          | Lee el lote. En `missing` dice qué falta cargar                                                           |
| `set_lot`          | Carga ubicación, medidas, rumbo del frente, retiros y desnivel. Solo lo que cambia                        |
| `set_surroundings` | Terrenos vecinos más altos o más bajos y sus muros, lado por lado. Repetirla corrige; `null` saca el lado |
| `set_lawn`         | Pasto en todo el lote, con hueco en las piletas                                                           |
| `add_pool`         | Pileta enterrada. Avisa si no entra en el lote                                                            |
| `sun_position`     | Dónde estaba el sol en una fecha y hora: con la sombra de una foto se deduce la orientación               |
| `analyze_sun`      | Horas de sol en invierno, equinoccio y verano, por lado y por zona libre del lote, con consejos y límites |

Las de Pascal que más se usan (la lista completa, unas 90, sale con `node scripts/mcp.mjs`):

| Para            | Herramientas                                                                       |
| --------------- | ---------------------------------------------------------------------------------- |
| Elegir proyecto | `list_scenes`, `load_scene`                                                        |
| Construir       | `create_room`, `add_wall`, `add_door`, `add_window`, `create_stair`, `create_roof` |
| Amueblar        | `search_assets`, `furnish_room`, `place_items`                                     |
| Mirar y medir   | `get_scene`, `get_level_summary`, `measure`                                        |
| Revisar         | `verify_scene`, `check_collisions`                                                 |
| Corregir        | `move_node`, `delete_node`, `undo`, `redo`                                         |

Coordenadas: metros, con el origen en el centro del lote. `x` crece a la derecha y `z` hacia abajo en el plano; en un lote
nuevo, el frente queda arriba (`z` negativo).

## Cómo se comunica con el motor

```
IA ──MCP──▶ /api/mcp ──▶ operaciones de Pascal ──▶ almacén local (SQLite)
                                                        │ aviso: "hay versión nueva"
Editor abierto ◀── trae la escena ◀── /api/scenes/:id/events
      └── lo que editás vos ──▶ /api/scenes/:id ──▶ almacén local ──▶ la IA lo toma en su próxima herramienta
```

La IA no maneja la pantalla: cambia la misma escena que edita la persona, con las mismas reglas de Pascal. El porqué está en
la [ADR 0004](adr/0004-ia-por-mcp-y-escena-en-vivo.md).

## Límites

- Primero `load_scene`: sin un proyecto cargado, los cambios no se ven en tu casa. Cada conexión es una sesión aparte.
- Si la persona y la IA cambian algo en el mismo instante, queda lo que se guardó primero. Esperá a que la IA termine antes de
  editar.
- La IA tiene que poder ver imágenes. Un modelo chico se equivoca más al medir en fotos: dale las cotas escritas.
- Funciona con programas instalados en esta computadora. Un chat en la web no llega a `localhost`.
- Las vigas se ven de madera o acero: Pascal no permite pintarlas.
- `analyze_sun` supone cielo despejado y suelo plano. Cuenta la sombra de muros y cercos dibujados; no la de techos, árboles,
  cerros ni vecinos sin dibujar.
- `photo_to_scene`, `analyze_floorplan_image` y `analyze_room_photo` necesitan un programa con _MCP sampling_; si no lo tiene,
  responden `sampling_unavailable`. En ese caso, pasale la imagen a la IA en el chat y que dibuje con las demás herramientas.
- `view_scene` (la IA mira la escena) y `add_object` (objetos generados por código) todavía no están habilitadas.
- Es un anteproyecto. El cálculo y la firma son de un profesional.
