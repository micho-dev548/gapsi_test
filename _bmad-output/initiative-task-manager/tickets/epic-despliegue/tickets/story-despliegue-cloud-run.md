---
id: 1
type: story
title: "Backend desplegado en Cloud Run con README y colección"
parent: epic-despliegue
covers: [E04-REQ-01, E04-REQ-02, E04-REQ-03, E04-REQ-04, E04-REQ-05, E04-REQ-06]
okrs: [OKR-1, OKR-2, OKR-4]
invariants: [INV-8]
context: [_bmad-output/initiative-task-manager/arch-spine-task-manager/arch-spine-task-manager.md, ia/agents/neo.md, AGENTS.md]
after: ["3.1"]
refined: true
hitl: true
risk: medium
---

# Backend desplegado en Cloud Run con README y colección

## Description

Dueño: **Neo**, con pasos humanos del usuario (proyecto GCP, `gcloud auth`, Client ID). Tank despliega los índices con `firebase deploy`.

## Requirements

- Cubre E04-REQ-01 a E04-REQ-06 tal como están en la [épica](../epic-despliegue.md#requirements).
- **Secretos:** IF una variable es secreta o es el Client ID, THEN el despliegue shall pasarla por `--set-env-vars` o Secret Manager, nunca en el repo (INV-8).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E04-REQ-01 | curl directo al servicio Go | 403 de Cloud Run | curl |
| E04-REQ-02 | curl al gateway sin token | 401 | curl |
| E04-REQ-04 | Clon limpio + README | Backend responde `/health` en ≤ 15 min | Cronómetro |
| E04-REQ-05 | Ejecutar colección | Todas las peticiones pasan | Postman/Newman |
| E04-REQ-06 | 20 `curl -w` a `GET /tasks` | p95 < 500 ms | Script |

Verify: la colección Postman pasa contra la URL desplegada.

## References

- parent — _bmad-output/initiative-task-manager/tickets/epic-despliegue/epic-despliegue.md, section Requirements
- architecture — _bmad-output/initiative-task-manager/arch-spine-task-manager/arch-spine-task-manager.md (AD-5, Structural seed and operations)
