# ADR 0003 · Almacén local compartido con el MCP

**Estado:** aceptada · 2026-12-23

## Decisión

Guardar en SQLite local (`~/.tekton/data/tekton.db`, o `TEKTON_DATA_DIR`) con el `SqliteSceneStore` de Pascal.

## Por qué

Es el mismo contrato que usa su servidor MCP: cuando Claude construya (hito M4) va a escribir en el mismo lugar que
el editor. Trae control de versiones optimista, así dos pestañas no se pisan.

## Consecuencias

- La API no tiene usuarios ni contraseña: el servidor escucha solo en `localhost`. No exponerla a la red así.
- `node:sqlite` figura como experimental en Node 22; de ahí la versión de Node fijada.
