---
id: 1
type: story
title: "Firestore listo con índice, reglas y datos de prueba"
parent: epic-persistencia
covers: [E03-REQ-01, E03-REQ-02, E03-REQ-03]
okrs: [OKR-1, OKR-4]
invariants: [INV-7, INV-8]
context: [_bmad-output/initiative-task-manager/arch-spine-task-manager/arch-spine-task-manager.md, sources/database/AGENTS.md, sources/database/firestore.indexes.json, sources/database/firestore.rules]
after: []
refined: true
hitl: false
risk: low
status: done
assignee: Tank
---

# Firestore listo con índice, reglas y datos de prueba

## Description

Dueño: **Tank**. Deja el emulador con el índice del listado, reglas cerradas y datos de prueba para el scroll infinito.

## Requirements

- **E03-REQ-01 — Índice del listado:** `firestore.indexes.json` shall declarar en `tasks` el índice `userId ASC, eliminada ASC, creadoEn DESC`.
- **E03-REQ-02 — Reglas cerradas:** `firestore.rules` shall denegar toda lectura y escritura de clientes.
- **E03-REQ-03 (OKR-1) — Seed:** WHEN se ejecuta el seed contra el emulador, el script shall crear ~30 tareas de dos usuarios, con una eliminada y varias completadas.
- **E03-REQ-03b — Documentación:** `scripts-db/` shall incluir `schema.md` (colecciones `tasks` y `users`), `seed.js` y un README con los comandos.

## Invariants & Boundaries

- Binding invariants: `INV-7` (sin borrado físico), `INV-8` (sin secretos)
- Must not change: puerto 8085 y proyecto `demo-gapsi` del emulador.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E03-REQ-01 | Leer `firestore.indexes.json` | Índice con los 3 campos en orden | Revisión del archivo |
| E03-REQ-02 | Cliente sin Admin SDK escribe | Rechazado | Reglas `allow read, write: if false` |
| E03-REQ-03 | `npm run seed` con emulador arriba | ~30 docs en `tasks`, 2 en `users` | UI del emulador o conteo en el script |

Verify: con `npm run emulator` arriba, `npm run seed` carga los datos y la UI del emulador (puerto 4000) los muestra.

## References

- parent — _bmad-output/initiative-task-manager/tickets/epic-persistencia/epic-persistencia.md, section Requirements
- architecture — _bmad-output/initiative-task-manager/arch-spine-task-manager/arch-spine-task-manager.md (AD-8, AD-10, Structural seed and operations)
