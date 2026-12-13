// Configuración del gateway desde variables de entorno (nada hardcodeado, INV-8).
export function loadConfig(env = process.env) {
  return {
    port: Number(env.PORT ?? 8080),
    // Audience del ID token de Google; vacío = todo token se rechaza con 401.
    googleClientId: env.GOOGLE_CLIENT_ID ?? '',
    tasksServiceUrl: env.TASKS_SERVICE_URL || 'http://localhost:8081',
    allowedOrigins: (env.ALLOWED_ORIGINS ?? '')
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean),
    // AD-5: en local SERVICE_AUTH=false; en Cloud Run el proxy envía un ID token de servicio.
    serviceAuth: (env.SERVICE_AUTH ?? '').trim().toLowerCase() !== 'false',
  }
}
