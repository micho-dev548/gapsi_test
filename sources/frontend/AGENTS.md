<!-- bmad:context -->
<!-- Verified 2026-12-12 against 4c2aad0. Managed by bmad-project-context; edits inside this block are replaced on refresh. Keep anything you want preserved outside the markers. -->

## Frontend (React 19 + Vite + TypeScript)

UI del Task Manager con Tailwind v4 y Font Awesome, desarrollada con SDD (Spec Kit). Reglas generales en el `AGENTS.md` de la raíz.

## Running and verifying

- El lint es `oxlint` (`npm run lint`); no agregar ESLint.
- Verificar con `npm run lint && npm run build`; el build corre `tsc -b` y falla con errores de tipos.
- Deploy a Firebase Hosting (variables de producción en `.env.production.local`, ignorado por git): `npm run build && npx -y firebase-tools deploy --only hosting --project gapsi-task-manager-2026`.

## Conventions that differ from defaults

- Atomic Design: `src/components/{atoms,molecules,organisms,templates}`, más `pages/`, `context/`, `hooks/`, `services/` y `utils/`.
- Patrones obligatorios: Provider (`AuthContext`), Custom Hook (`useInfiniteTasks`, con `IntersectionObserver`) y Facade (`services/taskService`). Componentes y hooks nunca llaman a `fetch` directo.
- Configuración solo en variables `VITE_*` del `.env`; nunca URLs ni el Client ID en el código.
- Tareas completadas con `line-through`. Fecha `dd-mmm-yy` y hora `hh:mm` se calculan desde `creadoEn` en `utils/`.
- Sin usuario autenticado no se muestra la app; el header muestra nombre y correo de Google.

<!-- /bmad:context -->
