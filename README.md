# Task Manager – Examen práctico Gapsi

App de tareas full-stack desarrollada con IA. React 19 + Vite → gateway Node/Express → servicio Go/Gin → Firestore, con login de Google.

```
Frontend (5173) ──ID token──▶ Gateway (8080, público) ──X-User-*──▶ Servicio Go (8081, privado) ──▶ Firestore
```

## Estructura de la entrega

| Carpeta | Contenido |
|---|---|
| `sources/frontend` | React 19 + Vite + Tailwind v4 + Font Awesome (Atomic Design; Provider, Custom Hook, Facade) |
| `sources/gateway` | Node 26 + Express 5: valida el ID token de Google, CORS y proxy (Middleware, Proxy) |
| `sources/backend` | Go 1.27.1 + Gin, arquitectura hexagonal (Repository, Factory) |
| `sources/database` | Emulador, reglas e índices de Firestore |
| `oas/` | Contrato `openapi.yaml`, colección Postman (`oas/postman/`) y proyecto SoapUI (`oas/soapui/`) |
| `scripts-db/` | Esquema (`schema.md`) y datos de prueba (`seed.js`) |
| `ia/` | Agentes (Neo, Trinity, Tank) y skills usados para construir el proyecto |
| `_bmad-output/`, `specs/` | Planificación BMad (PRD, arquitectura, historias) y specs SDD del frontend |
| `video/` | Video de la entrega |

## URLs desplegadas

- **App (Firebase Hosting):** https://gapsi-task-manager-2026.web.app
- Gateway (API pública): https://gateway-641936169686.northamerica-south1.run.app
- Servicio Go (privado; si se le llama directo responde 403): https://backend-641936169686.northamerica-south1.run.app

## Cómo se construyó con IA

- **Backend con BMad.** Usamos 3 agentes BMad, John (PRD), Winston (arquitectura) y Sofia (épicas e historias), y 2 agentes propios: Neo (gateway y Go) y Tank (Firestore). Todo lo producido está en `_bmad-output/initiative-task-manager/`: el [PRD](_bmad-output/initiative-task-manager/prd-task-manager/prd-task-manager.md), la [arquitectura](_bmad-output/initiative-task-manager/arch-spine-task-manager/arch-spine-task-manager.md) y las [historias](_bmad-output/initiative-task-manager/tickets/).
- **Frontend con SDD (Spec Kit).** Trinity siguió el flujo specify → clarify → constitution → plan → tasks → implement. El resultado está en [`specs/001-task-manager-web/`](specs/001-task-manager-web/), y la constitución en `.specify/memory/constitution.md`.
- **OpenAPI con VibeCoding.** Neo generó [`oas/openapi.yaml`](oas/openapi.yaml) conversando con la IA, historia por historia: primero el contrato y después el código. Lo hizo a partir de las decisiones del PRD y la arquitectura (forma del error, cursor, códigos 400/401/403/404/409/410).
- **Agentes, prompts, skills y herramientas** en [`ia/`](ia/): [agentes](ia/agents/), [prompts](ia/prompts/), [skills](ia/skills/), [herramientas y MCP](ia/mcp/README.md).

## Patrones de diseño

En el código, cada patrón está marcado con un comentario `// PATTERN: <Nombre> — <motivo>`.

| Capa | Patrón | Dónde |
|---|---|---|
| Frontend | Provider | `sources/frontend/src/context/AuthContext.tsx` |
| Frontend | Custom Hook | `sources/frontend/src/hooks/useInfiniteTasks.ts` |
| Frontend | Facade | `sources/frontend/src/services/taskService.ts` |
| Gateway | Middleware (Chain of Responsibility) | `sources/gateway/src/app.js` |
| Gateway | Proxy | `sources/gateway/src/proxy/tasksServiceClient.js` |
| Servicio Go | Repository | `sources/backend/internal/ports/`, `internal/adapters/firestore/` |
| Servicio Go | Factory | `sources/backend/internal/domain/task.go` (`NewTask`) |

## Arranque local (≤ 15 min)

Requisitos: Node ≥ 26, Go 1.27.1 y Java ≥ 11 (para el emulador de Firestore), además de un OAuth Client ID web de Google con el origen `http://localhost:5173`.

```bash
# 1. Emulador de Firestore (terminal 1)
cd sources/database && npm install && npm run emulator

# 2. Datos de prueba (terminal 2): 2 usuarios y 30 tareas
cd scripts-db && npm install && npm run seed:emulator

# 3. Servicio Go (terminal 3)
cd sources/backend
cp .env.example .env
sed -i 's/^GCP_PROJECT_ID=.*/GCP_PROJECT_ID=demo-gapsi/' .env    # proyecto demo del emulador
go run ./cmd/api
curl localhost:8081/health                                       # {"status":"ok"}
curl -H "X-User-Id: seed-user-1" "localhost:8081/tasks?limit=5"  # tareas del seed

# 4. Gateway (terminal 4)
cd sources/gateway
cp .env.example .env          # poner GOOGLE_CLIENT_ID; SERVICE_AUTH=false en local
npm install && npm start
curl localhost:8080/health    # 200
curl localhost:8080/tasks     # 401 sin token

# 5. Frontend (terminal 5)
cd sources/frontend
cp .env.example .env          # poner VITE_GOOGLE_CLIENT_ID (el mismo Client ID)
npm install && npm run dev    # http://localhost:5173
```

| Proyecto | Variable | Valor local |
|---|---|---|
| backend | `PORT` | `8081` |
| backend | `GCP_PROJECT_ID` | `demo-gapsi` |
| backend | `FIRESTORE_EMULATOR_HOST` | `localhost:8085` |
| gateway | `PORT` | `8080` |
| gateway | `GOOGLE_CLIENT_ID` | OAuth Client ID (web) |
| gateway | `TASKS_SERVICE_URL` | `http://localhost:8081` |
| gateway | `ALLOWED_ORIGINS` | `http://localhost:5173` |
| gateway | `SERVICE_AUTH` | `false` |
| frontend | `VITE_GOOGLE_CLIENT_ID` | OAuth Client ID (web) |
| frontend | `VITE_API_URL` | `http://localhost:8080` |

Los archivos `.env` no se versionan. El repo solo incluye los `.env.example`.

## GraphQL

El gateway expone `POST /graphql` con la misma autenticación que REST (`Authorization: Bearer <ID token de Google>`). El schema está en [`oas/schema.graphql`](oas/schema.graphql).
- Queries: `tasks(limit, cursor)` y `me`.
- Mutations: `createTask`, `setCompletada` y `deleteTask`.
- Los errores del servicio Go llegan en `errors[].extensions` con la forma `{ code, status }`.

```bash
curl -X POST https://gateway-641936169686.northamerica-south1.run.app/graphql \
  -H "Authorization: Bearer $ID_TOKEN" -H 'Content-Type: application/json' \
  -d '{"query":"{ tasks(limit: 5) { items { id titulo completada creadoEn } nextCursor } }"}'
```

## Tests

```bash
cd sources/backend  && go vet ./... && go test ./...   # con FIRESTORE_EMULATOR_HOST=localhost:8085 también corren los de integración
cd sources/gateway  && npm test                        # cobertura: npm run coverage
cd sources/frontend && npm run lint && npm run build && npm test
```

Colección Postman: `oas/postman/task-manager.postman_collection.json`. Usa las variables `baseUrl` e `idToken` y recorre login, CRUD, paginación y errores (401, 404, 410).

Proyecto SoapUI: `oas/soapui/task-manager-soapui-project.xml`. Tiene un TestSuite con health, los 401 sin token y el flujo con token: crear, listar, completar, borrar y el 410 al repetir. El token se pone en la propiedad `token`; ver [oas/soapui/README.md](oas/soapui/README.md).

## Despliegue (Cloud Run)

El despliegue está en la región `northamerica-south1`, la misma que Firestore. El gateway es público. El servicio Go es privado y solo lo invoca la service account del gateway. Cada servicio se construye con su `Dockerfile`.

```bash
P=gapsi-task-manager-2026; R=northamerica-south1

# Service accounts con mínimo privilegio
gcloud iam service-accounts create backend-sa --project $P
gcloud iam service-accounts create gateway-sa --project $P
gcloud projects add-iam-policy-binding $P --role roles/datastore.user \
  --member serviceAccount:backend-sa@$P.iam.gserviceaccount.com --condition=None

# Servicio Go privado
gcloud run deploy backend --source sources/backend --region $R --project $P \
  --no-allow-unauthenticated --service-account backend-sa@$P.iam.gserviceaccount.com \
  --set-env-vars GCP_PROJECT_ID=$P,GIN_MODE=release --max-instances 2

# Solo el gateway puede invocarlo
gcloud run services add-iam-policy-binding backend --region $R --project $P \
  --member serviceAccount:gateway-sa@$P.iam.gserviceaccount.com --role roles/run.invoker

# Gateway público
gcloud run deploy gateway --source sources/gateway --region $R --project $P \
  --allow-unauthenticated --service-account gateway-sa@$P.iam.gserviceaccount.com \
  --set-env-vars "^@^TASKS_SERVICE_URL=https://backend-641936169686.northamerica-south1.run.app@SERVICE_AUTH=true@ALLOWED_ORIGINS=http://localhost:5173@GOOGLE_CLIENT_ID=" \
  --max-instances 2

# Cargar el OAuth Client ID (no va en el repo)
gcloud run services update gateway --region $R --project $P --update-env-vars GOOGLE_CLIENT_ID=<client-id>

# Índices y reglas de Firestore
cd sources/database && npx firebase deploy --only firestore:indexes,firestore:rules --project $P
```

Verificación: llamado directo, el servicio Go responde 403; el `/health` del gateway responde 200 y `/tasks` sin token, 401.

## Empaquetar la entrega

`.claude/` contiene symlinks hacia `ia/`. Para no duplicar contenido, hay que conservarlos con `-y` en zip o usar `tar`:

```bash
git archive --format=tar.gz -o gapsi-task-manager.tar.gz HEAD   # solo archivos versionados
# o bien: zip -r -y gapsi-task-manager.zip . -x "*/node_modules/*" "*/.env" "graphify-out/*"
```
