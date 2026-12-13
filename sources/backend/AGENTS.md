<!-- bmad:context -->
<!-- Verified 2026-12-12 against 4c2aad0. Managed by bmad-project-context; edits inside this block are replaced on refresh. Keep anything you want preserved outside the markers. -->

## Backend (Go + Gin)

Servicio de tareas con arquitectura hexagonal; solo lo llama el gateway. Reglas generales en el `AGENTS.md` de la raíz.

## Running and verifying

- Correr `go run ./cmd/api` desde `sources/backend`: `godotenv` lee el `.env` del directorio actual y desde otro lado arranca sin configuración.
- En local apuntar al emulador con `FIRESTORE_EMULATOR_HOST=localhost:8085`; sin esa variable el SDK intenta conectarse a GCP.
- Cobertura: `go test -coverprofile=coverage.out ./internal/... && go tool cover -func=coverage.out` (meta ≥ 90% por función en `adapters/http` y `app`).

## Conventions that differ from defaults

- Capas: `internal/domain` (entidades y Factory), `internal/ports` (interfaces), `internal/app` (casos de uso), `internal/adapters/{http,firestore}`; el dominio nunca importa Gin ni Firestore.
- Patrones obligatorios: Repository (`TaskRepository` + `FirestoreTaskRepository`) y Factory (`NewTask`).
- Tests table-driven, escritos antes que el código (TDD); los casos de uso se prueban con el repositorio mockeado.
- Toda operación filtra por `userId` (header `X-User-Id` del gateway): un usuario nunca lee ni modifica tareas de otro.

<!-- /bmad:context -->
