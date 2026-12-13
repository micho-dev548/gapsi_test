# scripts-db — Estructura y datos de Firestore

Esquema completo (colecciones, campos, índices, reglas): [schema.md](schema.md).
Índices, reglas y emulador están en `sources/database/`.

## Requisitos

- Node ≥ 26
- Java (para el emulador de Firestore)
- Dependencias: `cd scripts-db && npm install` y `cd sources/database && npm install`

## Variables de entorno

| Variable | Uso | Default |
|---|---|---|
| `FIRESTORE_EMULATOR_HOST` | Si está definida, el seed apunta al emulador | — |
| `GCP_PROJECT_ID` | Proyecto de Firestore (obligatoria contra GCP) | `demo-gapsi` con emulador |
| `SEED_USER_ID` | `sub` del usuario de prueba 1 (usa tu `sub` real de Google para ver los datos en la UI) | `seed-user-1` |
| `SEED_USER_ID_2` | `sub` del usuario de prueba 2 | `seed-user-2` |

No hay credenciales en el código: contra GCP se usan Application Default Credentials (`gcloud auth application-default login`).

## Local (emulador)

```bash
# Terminal 1: emulador (Firestore en 8085, UI en http://localhost:4000)
cd sources/database && npm run emulator

# Terminal 2: datos de prueba
cd sources/database && npm run seed
# equivalente:
cd scripts-db && npm run seed:emulator
# o, desde la raíz:
FIRESTORE_EMULATOR_HOST=localhost:8085 node scripts-db/seed.js
```

El seed imprime los conteos al terminar (30 tareas, 2 usuarios, 1 eliminada por usuario). También se pueden ver en http://localhost:4000/firestore.

El emulador no guarda datos entre reinicios: hay que correr el seed cada vez que se levanta.

## GCP

```bash
# Índices y reglas
cd sources/database && npx firebase deploy --only firestore:indexes,firestore:rules --project <GCP_PROJECT_ID>

# Datos de prueba
GCP_PROJECT_ID=<proyecto> SEED_USER_ID=<tu-sub> node scripts-db/seed.js
```

Verificar en la consola de Firestore: colecciones `users` y `tasks`, y en "Índices" el compuesto `tasks: userId ↑, eliminada ↑, creadoEn ↓` en estado "Habilitado".

## Idempotencia

Correr el seed varias veces no duplica datos: los usuarios usan id = `sub` y cada tarea se reconoce por `(userId, titulo)` y se actualiza en su mismo documento.
