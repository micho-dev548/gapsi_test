# Prompts de delegación a los agentes

La sesión principal (Claude Code) orquesta a los agentes de `ia/agents/`. Cada agente escribe solo en sus carpetas, controlado por el hook `ia/tools/guard-scope.mjs`. Lo que necesita de otra capa lo pide con un bloque `## SOLICITUD → <Agente>`. Abajo va el resumen de cada encargo, en el orden de ejecución.

| # | Agente | Encargo (resumen del prompt) | Resultado |
|---|---|---|---|
| 1 | Neo | Analizar el PRD y el código y proponer el radar de acoplamiento y opciones para OQ-1..4, solo lectura | 10 señales transversales y una recomendación por OQ |
| 2 | Tank | Historia 1.1: índice `userId+eliminada+creadoEn desc`, reglas cerradas, `scripts-db/` (schema, seed, README) | Seed idempotente de 30 tareas; clientes reciben 403 |
| 3 | Neo | Historia 1.2: dominio, puertos y repositorios Firestore con TDD contra el emulador | 12 tests de integración en verde |
| 4 | Tank | Verificar la conectividad con el emulador y con Firestore real, sin crear nada | Emulador OK; en GCP faltaban ADC e índice |
| 5 | Tank | Desplegar índices y reglas en `gapsi-task-manager-2026` | Índice READY, reglas publicadas (403) |
| 6 | Neo | Historia 2.1: API `/tasks` (Factory, casos de uso, 404/403/410, errores AD-3, OAS) | Tests + curl contra el emulador |
| 7 | Neo | Historia 3.1: gateway (Middleware, Proxy), `/login`, `/register`, alta automática y cobertura ≥ 90 % | 100 % de cobertura en handlers; 40/40 tests en el gateway |
| 8 | Neo | Historia 4.1: Cloud Run (Go privado, gateway público, IAM), colección Postman, texto del README | Desplegado en `northamerica-south1` |
| 9 | Trinity | `/speckit-specify` de la app web | `specs/001-task-manager-web/spec.md` |
| 10 | Trinity | `/speckit-clarify` con las 3 respuestas, checklist, `/speckit-constitution`, `/speckit-plan` | Spec aclarada, constitución v1.0.0, plan |
| 11 | Trinity | `/speckit-tasks` y `/speckit-implement` | 34/34 tareas; lint y build en verde |
| 12 | Trinity | Desplegar en Firebase Hosting con el build de producción | https://gapsi-task-manager-2026.web.app |
| 13 | Neo | GraphQL en el gateway, que orquesta al servicio Go | `POST /graphql` |

Los prompts completos piden siempre lo mismo:
- leer la historia BMad o la spec y la arquitectura;
- trabajar con TDD;
- correr `go vet`, `go test`, `npm test` o `lint && build`;
- hacer una prueba real con curl o en el navegador;
- detener solo los procesos propios;
- no hacer commit;
- reportar la salida real.
