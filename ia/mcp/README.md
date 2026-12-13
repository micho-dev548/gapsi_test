# MCP y herramientas usadas

## MCP
El proyecto no configura servidores MCP propios: no hay `.mcp.json`. El desarrollo se hizo con las herramientas nativas de Claude Code: lectura y edición de archivos, Bash, subagentes y skills.

## Herramientas
| Herramienta | Para qué se usó |
|---|---|
| Claude Code (Opus 5.5) | Sesión principal: orquesta a los agentes, revisa y hace los commits |
| Subagentes Neo, Trinity y Tank (`ia/agents/`) | Backend, frontend y base de datos, cada uno en su carpeta |
| `ia/tools/guard-scope.mjs` | Hook PreToolUse que bloquea las escrituras de un agente fuera de su territorio |
| BMad Method 7.2.1 (`ia/skills/bmad-*`) | PRD (John), arquitectura (Winston), épicas e historias (Sofia) del backend |
| Spec Kit 1.5.1 (`ia/skills/speckit-*`) | SDD del frontend: specify, clarify, constitution, plan, tasks, implement |
| graphify (`ia/skills/graphify`) | Grafo de conocimiento del código para consultas de los agentes |
| gcloud CLI | Cloud Run, IAM y verificación de Firestore |
| firebase-tools | Emulador de Firestore, despliegue de índices y reglas, Firebase Hosting |
| Postman | Colección `oas/postman/` con los recorridos de la API |
