<!-- bmad:context -->
<!-- Verified 2026-12-12 against 4c2aad0. Managed by bmad-project-context; edits inside this block are replaced on refresh. Keep anything you want preserved outside the markers. -->

## Gateway (Node 26 + Express)

API pública: valida el ID token de Google y hace proxy al backend en Go. Reglas generales en el `AGENTS.md` de la raíz.

## Running and verifying

- `npm start` y `npm run dev` cargan `.env` con `node --env-file-if-exists`; no agregar `dotenv`.
- Tests con `node:test` (`npm test`, archivos `test/*.test.js`); no agregar Jest ni Vitest.
- Cobertura con `npm run coverage` (meta ≥ 90% de líneas en `src/`, Google y Go simulados).

## Conventions that differ from defaults

- ES modules (`"type": "module"`): usar `import`, nunca `require`.
- Patrones obligatorios: Middleware / Chain of Responsibility (`verifyGoogleToken` → validación → handler) y Proxy (`src/proxy/`, cliente del backend).
- Validar el token con `google-auth-library` (audience `GOOGLE_CLIENT_ID`); sin token válido responder 401 y no llegar al backend.
- Reenviar la identidad al backend en el header `X-User-Id`; nunca aceptar ese header desde el cliente.

<!-- /bmad:context -->
