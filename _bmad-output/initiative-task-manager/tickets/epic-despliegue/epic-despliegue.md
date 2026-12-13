---
type: epic
title: "E04 · Despliegue y entrega"
parent: initiative-task-manager
covers: [CAP-6]
okrs: [OKR-1, OKR-2, OKR-4]
invariants: [INV-8]
sources: [_bmad-output/initiative-task-manager/prd-task-manager/prd-task-manager.md]
companions: [_bmad-output/initiative-task-manager/arch-spine-task-manager/arch-spine-task-manager.md]
after: [epic-acceso-seguro]
refined: true
status: done
risk: medium
---

# E04 · Despliegue y entrega

## Description

Gateway público y servicio Go privado en Cloud Run, índices desplegados, README para levantar todo en local y colección Postman.

## Outcome

El evaluador recorre UJ-1 y UJ-2 contra la URL desplegada y levanta el backend en local en ≤ 15 min.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-1 | Recorridos UJ-1..3 | 0 de 3 | 3 de 3 local | 3 de 3 Cloud Run | + colección | Prueba manual | todas |
| OKR-2 | Minutos clon → local | sin README | ≤ 30 | ≤ 15 | ≤ 5 | Cronómetro | todas |
| OKR-4 | p95 GET /tasks | sin desplegar | < 1 s | < 500 ms | < 200 ms | Cloud Run / curl -w | todas |

## Requirements

- **E04-REQ-01 — Servicio privado:** El servicio Go shall desplegarse en Cloud Run con `--no-allow-unauthenticated` y solo el gateway como invoker.
- **E04-REQ-02 — Gateway público:** El gateway shall desplegarse en Cloud Run con acceso público y `max-instances` ≤ 2.
- **E04-REQ-03 — Índices:** El índice de E03-REQ-01 shall estar desplegado en el Firestore del proyecto.
- **E04-REQ-04 (OKR-2) — README:** El README shall llevar de un clon limpio al backend respondiendo en local en ≤ 15 min.
- **E04-REQ-05 (OKR-1) — Colección:** La colección Postman shall recorrer UJ-1, UJ-2 y los errores de UJ-3.
- **E04-REQ-06 (OKR-4) — Latencia:** La medición de 20 llamadas a `GET /tasks` shall registrar p95 < 500 ms.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **1** (Neo + usuario) | Despliegue en Cloud Run, README y colección | E04-REQ-01..06 | INV-8 | OKR-1, OKR-2, OKR-4 |

## Done when

- La URL del gateway responde UJ-1 y UJ-2; el servicio Go directo responde 403.
- p95 medido < 500 ms y anotado en el README.

## Boundaries

- Non-goal: frontend en Firebase Hosting (Trinity).
- Touch point: proyecto GCP, OAuth Client ID y `gcloud`; owner: usuario.

## References

- parent — _bmad-output/initiative-task-manager/initiative-task-manager.md, section Capabilities
- architecture — _bmad-output/initiative-task-manager/arch-spine-task-manager/arch-spine-task-manager.md (AD-5, Structural seed and operations)
