# Lista de agentes del proyecto

## Agentes propios

Subagentes de Claude Code definidos en `ia/agents/` (enlazados desde `.claude/agents/`). Cada uno solo escribe en sus carpetas: un hook (`ia/tools/guard-scope.mjs`) bloquea cualquier edición fuera de ellas. Si necesitan algo de otra carpeta, se lo piden al agente dueño con un bloque `## SOLICITUD → <Agente>`.

| Agente | Rol | Escribe en |
|---|---|---|
| **Neo** | Backend: servicio Go, gateway Node y especificación OpenAPI. Metodología BMad + TDD | `sources/backend`, `sources/gateway`, `oas/`, `_bmad-output/` |
| **Trinity** | Frontend: React + Vite + Tailwind + Font Awesome. Metodología SDD con Spec Kit | `sources/frontend`, `specs/`, `.specify/memory/` |
| **Tank** | Base de datos: Firestore, emulador local, scripts de estructura y datos | `sources/database`, `scripts-db/` |

## Agentes de BMad

Instalados con BMad Method 7.2.1 como skills en `ia/skills/`. Se invocan por su nombre o por su skill.

| Persona | Skill | Rol |
|---|---|---|
| **Mary** | `bmad-agent-analyst` | Analista de negocio: investigación y análisis |
| **John** | `bmad-agent-pm` | Product Manager: PRD y requisitos |
| **Winston** | `bmad-agent-architect` | Arquitecto: arquitectura, ADR y diseño de la API |
| **Sofia** | `bmad-agent-po` | Product Owner: épicas, historias y tablero |
| **Sally** | `bmad-agent-ux-designer` | Diseñadora UX: diseño y `DESIGN.md` |
| **Amelia** | `bmad-agent-dev` | Desarrolladora: construye, revisa y acepta cambios |
| **BMad Agent** | `bmad` | Asesor y orquestador de BMad, instalación y setup |
