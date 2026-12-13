<!-- bmad:context -->
<!-- Verified 2026-12-12 against 4c2aad0. Managed by bmad-project-context; edits inside this block are replaced on refresh. Keep anything you want preserved outside the markers. -->

## Task Manager – Examen Gapsi

App de tareas (To-Do) full-stack del examen práctico de Gapsi, desarrollada con IA; se evalúa contra los requisitos y pesos del examen. React 19 + Vite → gateway Node/Express → backend Go/Gin → Firestore; login con Google SSO, cuyo ID token valida el gateway en cada request. Despliegue en Cloud Run (gateway y backend) y Firebase Hosting (frontend). Planificación BMad en `_bmad-output/`, specs SDD en `specs/`, contrato de la API en `oas/openapi.yaml`.

## Policy

- Commitear directo en `main` con Conventional Commits (`feat|fix|chore(scope): ...`); no crear ramas salvo que se pidan.
- Nunca commitear `.env` ni secretos: solo `.env.example` con valores vacíos (el repo es público). Nunca hardcodear secretos ni el Client ID; van en el `.env` de cada proyecto.
- Mantener la estructura de entrega del examen: `sources/`, `video/`, `oas/`, `scripts-db/`, `ia/` y el readme en la raíz. Nunca agregar material del examen (el PDF) al repo.
- No editar a mano `_bmad/`, `.specify/scripts/`, `.specify/templates/` ni las skills instaladas en `ia/skills/` (`bmad-*`, `bmod-*`, `speckit-*`, `graphify`); se actualizan con `npx bmad-method update`, `specify` o `graphify install`.
- Cada agente escribe solo en sus carpetas (hook `ia/tools/guard-scope.mjs`). Lo que toque otra carpeta se pide con un bloque `## SOLICITUD → <Agente>`; la sesión principal lo delega al dueño y devuelve la respuesta (los subagentes no pueden llamarse entre sí).

## Where things are

- Dueños: Neo → `sources/backend`, `sources/gateway`, `oas/`, `_bmad-output/` · Trinity → `sources/frontend`, `specs/`, `.specify/memory/` · Tank → `sources/database`, `scripts-db/`.
- Agentes en `ia/agents/` y skills en `ia/skills/`, enlazados desde `.claude/agents` y `.claude/skills`: editar en `ia/`.
- Cada proyecto tiene su guía: `sources/frontend/AGENTS.md`, `sources/gateway/AGENTS.md`, `sources/backend/AGENTS.md`, `sources/database/AGENTS.md`.

## Running and verifying

- No hay `package.json` ni `Makefile` en la raíz: correr cada comando dentro de su carpeta `sources/*`.
- Versiones requeridas: Node ≥ 26 (`engines` del gateway), Go 1.27.1 (`go.mod`).
- Puertos locales: frontend 5173, gateway 8080, backend 8081, emulador de Firestore 8085.
- Empaquetar la entrega con `zip -r -y` o `tar`; `zip -r` sigue los symlinks de `.claude/` y duplica `ia/`.

## Conventions that differ from defaults

- Campos de dominio en español (`titulo`, `descripcion`, `completada`, `eliminada`, `userId`, `creadoEn`; `users`: `nombre`, `email`, `foto`, `ultimoAcceso`), nunca en inglés (`createdAt`, `title`...). Colección `tasks`; el `id` lo genera Firestore.
- `creadoEn` (timestamp) es la única fuente de fecha y hora: ordena y pagina, la API lo entrega en ISO 8601 y el front lo muestra como `dd-mmm-yy` y `hh:mm`.
- Paginar con cursor (`startAfter` + `limit`), nunca con offset; el front hace scroll infinito con `IntersectionObserver`.
- Marcar cada patrón de diseño con `// PATTERN: <Nombre> — <motivo>`; los de cada capa están en la guía de su proyecto.
- Comentarios breves y claros en el código.

## Known pitfalls

- Spec Kit crea las specs en `specs/` de la raíz, no en `sources/frontend/specs`.

<!-- /bmad:context -->
