# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# Task Manager – Examen Gapsi

## Objetivo
App de tareas (To-Do) full-stack desarrollada con IA. Respetar requisitos y pesos del examen.

## Arquitectura
frontend (React 18+ + Vite, Tailwind, Font Awesome) → gateway (Node 26, Express) → backend (Go 1.27, Gin) → Firestore
- Auth: Google SSO. El gateway valida el ID token de Google en cada request.
- Despliegue: Cloud Run (gateway y backend), Firebase Hosting (frontend).

## Estructura del repo
- sources/frontend      → React + Vite (metodología SDD con Spec Kit)          :5173
- sources/gateway       → Node.js API Gateway (Express)                       :8080
- sources/backend       → Go + Gin, arquitectura hexagonal + TDD (BMad)       :8081
- sources/database      → config de Firestore (rules, indexes, emulador)       :8085
- oas/                  → openapi.yaml (VibeCoding)
- scripts-db/           → scripts de estructura y datos de Firestore (seed)
- ia/                   → agentes, prompts, skills, MCP usados

## Modelo de tarea
Colección `tasks`: id (lo genera Firestore), titulo, descripcion, completada, userId, creadoEn (timestamp)
- creadoEn es la única fuente de fecha y hora: ordena y pagina, y la API lo entrega en ISO 8601.
- El front lo muestra como fecha dd-mmm-yy y hora hh:mm (utils/formatDate y formatTime).

## Reglas
- Paginación con cursor (Firestore startAfter) + limit. Nunca offset.
- Scroll infinito en el front con IntersectionObserver.
- Tareas completadas se muestran tachadas (line-through).
- Patrones (marcar con `// PATTERN: <Nombre> — <motivo>`):
  - Front: Provider (AuthContext), Custom Hook (useInfiniteTasks), Facade (services/taskService). Estructura: Atomic Design.
  - Gateway: Middleware (Chain of Responsibility), Proxy.
  - Go: Repository, Factory.
- Configuración en archivos .env separados; nunca hardcodear secretos ni el Client ID.
- Comentarios breves y claros en el código.
- Tests: table-driven en Go.

## Agentes (ia/agents, enlazados desde .claude/agents)
Cada agente solo escribe en su carpeta; un hook (ia/tools/guard-scope.mjs) bloquea Edit/Write fuera de ella.
- Neo → sources/backend, sources/gateway, oas/, _bmad-output/ (historias BMad)
- Trinity → sources/frontend, specs/ (Spec Kit), .specify/memory/
- Tank → sources/database, scripts-db/
- Si un agente necesita algo de otra carpeta, no lo hace: termina con un bloque `## SOLICITUD → <Agente>`. La sesión principal delega esa solicitud al agente dueño y le devuelve la respuesta (los subagentes no pueden llamarse entre sí).

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
