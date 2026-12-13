# Proyecto SoapUI

`task-manager-soapui-project.xml` es un proyecto SoapUI (REST) generado a partir de `oas/openapi.yaml`.
Trae los endpoints `/health`, `/login`, `/register`, `/tasks` (GET y POST) y `/tasks/{id}` (PATCH y DELETE),
y un TestSuite con assertions de status.

## Importar

SoapUI 5.x: **File → Import Project** y elegir `oas/soapui/task-manager-soapui-project.xml`.

Propiedades del proyecto (pestaña *Custom Properties* del proyecto):

| Propiedad  | Valor por defecto                                          |
|------------|------------------------------------------------------------|
| `endpoint` | `https://gateway-641936169686.northamerica-south1.run.app` (local: `http://localhost:8080`) |
| `token`    | vacío                                                      |

Todas las peticiones protegidas mandan `Authorization: Bearer ${#Project#token}`.

## Poner el token

1. Inicia sesión en el frontend con Google.
2. Copia el ID token (DevTools → Network → cualquier llamada al gateway → header `Authorization`, sin `Bearer `).
3. Pégalo en la propiedad `token` del proyecto. Vence en ~1 hora. No lo guardes en el repo.

## TestSuite

| TestCase         | Qué prueba                                                                                   |
|------------------|----------------------------------------------------------------------------------------------|
| `Health`         | `GET /health` → 200 y `status = ok`                                                          |
| `Sin token 401`  | `GET /tasks` y `POST /tasks` sin token, `POST /login` con token inválido → 401               |
| `Flujo con token`| login 200 → register 201/409 → crear 201 → property transfer de `$.id` a `taskId` → listar 200 (contiene la tarea) → completar 200 → borrar 204 → completar la borrada 410 |

`Health` y `Sin token 401` corren sin token; `Flujo con token` necesita la propiedad `token`.

## Correr desde la terminal

```bash
# Health y 401 (sin token)
$SOAPUI_HOME/bin/testrunner.sh -s"Task Manager TestSuite" -c"Health" oas/soapui/task-manager-soapui-project.xml
$SOAPUI_HOME/bin/testrunner.sh -s"Task Manager TestSuite" -c"Sin token 401" oas/soapui/task-manager-soapui-project.xml

# Todo, con token y contra el gateway local
$SOAPUI_HOME/bin/testrunner.sh -P token="$TOKEN" -P endpoint=http://localhost:8080 oas/soapui/task-manager-soapui-project.xml
```
