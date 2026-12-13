<!-- bmad:context -->
<!-- Verified 2026-12-12 against 4c2aad0. Managed by bmad-project-context; edits inside this block are replaced on refresh. Keep anything you want preserved outside the markers. -->

## Database (Firestore)

Configuración de Firestore y su emulador local. Los scripts de estructura y datos van en `scripts-db/`. Reglas generales en el `AGENTS.md` de la raíz.

## Running and verifying

- `firebase` no está instalado global: usar `npm run emulator` o `npx firebase` dentro de `sources/database`.
- El emulador usa el proyecto demo `demo-gapsi` y no toca GCP; sus logs (`*-debug.log`) están ignorados.

## Conventions that differ from defaults

- `firestore.rules` bloquea todo acceso de clientes: solo el backend, con el SDK de servidor, lee y escribe. No abrir reglas para el front.
- Cada consulta nueva necesita su índice compuesto en `firestore.indexes.json` (el listado usa `userId ASC, eliminada ASC, creadoEn DESC`).

<!-- /bmad:context -->
