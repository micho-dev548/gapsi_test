# Quickstart: validar el Task Manager web

## Prerrequisitos

- Node ≥ 26; emulador de Firestore (8085), backend Go (8081) y gateway (8080) corriendo según
  las guías de `sources/database`, `sources/backend` y `sources/gateway`.
- Un Client ID OAuth web de Google con `http://localhost:5173` como origen autorizado.

## Arranque

```bash
cd sources/frontend
cp .env.example .env      # completar VITE_GOOGLE_CLIENT_ID; VITE_API_URL=http://localhost:8080
npm install
npm run lint && npm run build
npm run dev               # http://localhost:5173
```

## Escenarios (ver spec y `contracts/ui-contracts.md`)

| # | Paso | Resultado esperado |
|---|---|---|
| 1 | Sin `VITE_GOOGLE_CLIENT_ID`, abrir la app | Login con aviso "Configuración incompleta", sin pantalla en blanco |
| 2 | Abrir sin sesión | Solo la pantalla de login |
| 3 | Iniciar sesión con Google | Header con nombre y correo; lista visible |
| 4 | Recargar la página | Sigue la sesión (token en `sessionStorage`) |
| 5 | Crear tarea con título y descripción | Aparece arriba, con id corto, `dd-mmm-yy` y `hh:mm` |
| 6 | Título vacío o > 100, descripción > 500 | No se envía; mensaje y conteo de caracteres |
| 7 | Con > 10 tareas, bajar al final | Se cargan páginas de 10 sin repetidos; "No hay más tareas" al final |
| 8 | Marcar y desmarcar | Tachado inmediato; persiste al recargar |
| 9 | Eliminar → Cancelar / Confirmar | Cancelar no cambia nada; confirmar la quita |
| 10 | Eliminar en otra pestaña y marcar aquí | Aviso "La tarea ha sido eliminada" y se quita |
| 11 | Borrar el token de `sessionStorage` o esperar a que venza y actuar | 401 → login con aviso |
| 12 | Apagar el gateway y bajar en la lista | Aviso genérico y botón Reintentar |
| 13 | Cerrar sesión | Vuelve al login; la lista se descarta |
