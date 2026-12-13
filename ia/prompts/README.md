# Prompts usados durante el examen

Prompts del candidato a Claude Code (Opus 5.5), en orden y agrupados por fase. Se copian tal como se escribieron, con faltas de tipeo incluidas. Los prompts que la sesión principal envió a los agentes están en [delegaciones.md](delegaciones.md).

## 1. Preparación del repositorio
- `lee claude.md` → `/init`
- "a partir de ahora respondeme unica y solamente en espaniol, de forma clara y breve"
- "ayudame a crear la estructura de carpetas iniciales segun el proyecto, lee el pdf que esta en la raiz para que tengas mas contexto, de momento solo crea la estructura de carpetas basica, luego vamos a estructurar el proyecto dentro de una carpeta source"
- "ok, donde vamos a colocar las skills y los agentes que vayamos a crear a futuro" → "si, crea las subcarpetas y los symlinks"
- "instala esta skill: https://github.com/Graphify-Labs/graphify" → `/graphify .`
- "si, crea el .gitignore y saca el pdf del repo"

## 2. Proyectos base
- "hagamos un plan para el desarrollo del documento, en la carpeta source vamos a crear 3 sub-carpetas, una para backend, otra para front-end, y otra para la base de datos / el front end va a estar en react con vite y tailwind / el backend va a estar en go con orm gorm y gin / la Base de datos va a estar en postgress / se tiene que inicializar un proyecto base para cada carpeta"
  - Ajuste tras revisar el examen: se eligió Firestore en vez de Postgres y se agregó el gateway Node (4 proyectos).
- "si, ejecuta el plan con el esqueleto mínimo"

## 3. Agentes IA propios
- "crea los agentes Tank, Neo y Trinity en ia/agents / Neo es el agente especifico para backend, este agente solo toca codigo de backend, no puede tocar codigo ni de front end ni de base de datos. / Trinity es el agente de especifico de frontend, no puede tocar codigo ni de backend ni de base de datos. / Tank es el agente de de base de datos, como experto de base de datos solo toca lo de base de datos, no toca ni front end ni backend. / cualquier agente que necesite de codigo de algun otro proyecto, interactua con el agente de ese proyecto. [...]"
- "si, corrige las inconsistencias de los agentes"

## 4. BMad (backend)
- "instala BMad y Spec Kit en el proyecto" → `bmad setup` → "ejecuta bmad-project-context"
- "planifica el backend con Winston Sofia y jhon"
- PRD con John, sección por sección: "las épicas están bien, avancemos seccion por seccion para ir paso a paso y controlar todo minuciosamente"
  - Decisiones del usuario: 404 si la tarea no existe, 403 si es de otro usuario, 410 con mensaje si está eliminada. Colección `users` con `POST /register` y `POST /login`. Borrado lógico. GraphQL, filtros y compartir quedan para después.
- Arquitectura con Winston: "está bien, cierra y pasa al radar de acoplamiento, para armar el backend dale ordenes a neo el es el expero en backend" → "cambia a modo rapido, hay que terminar todo" → "si, apruébalas, haz el commit"
- Historias con Sofia y delegación: "si, arranca con Sofia y luego delega a Tank y Neo"
- "en lo que estas, paralelamente verifica conectividad con firestore" (Tank) → "si, que Tank despliegue el índice y las reglas"
- "que avance Neo con la historia 3.1" → "ha que hacer un code coverage sobre los handlers con mocks para verificar que funcionan los endpoint" → "que Neo avance con la historia 4.1"

## 5. SDD con Spec Kit (frontend)
- "si, arranca Trinity con speckit-specify"
- Clarify (respuestas del usuario): la sesión se guarda en `sessionStorage` hasta que vence el token, el id se muestra corto y discreto, y el mes va en español (`12-dic-26`).
- "que Trinity siga con speckit-tasks e implement"
- "que Trinity despliegue el frontend en Firebase Hosting"

## 6. Cierre
- "ya inicié sesión y funciona, que mas faltaria desarrollar acorde al documento y las tareas pendientes"
- "si, arranca con ia, README y GraphQL"
