// Configuración solo desde variables VITE_* del .env; nada hardcodeado.
const googleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '').trim()
const apiUrl = (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '')

export const config = { googleClientId, apiUrl }

// Variables que faltan; la UI las muestra en lugar de fallar en blanco.
export const missingConfig: string[] = [
  ...(googleClientId ? [] : ['VITE_GOOGLE_CLIENT_ID']),
  ...(apiUrl ? [] : ['VITE_API_URL']),
]
