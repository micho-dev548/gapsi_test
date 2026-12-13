import { config } from './config'

// Envoltorio de Google Identity Services: carga el script una vez y pinta el botón oficial.
const GIS_SRC = 'https://accounts.google.com/gsi/client'

let scriptPromise: Promise<void> | null = null
let initialized = false
let onCredential: ((credential: string) => void) | null = null

function loadScript(): Promise<void> {
  if (window.google?.accounts) return Promise.resolve()
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = GIS_SRC
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => {
      scriptPromise = null
      reject(new Error('No se pudo cargar Google Identity Services'))
    }
    document.head.appendChild(script)
  })
  return scriptPromise
}

// Pinta el botón "Iniciar sesión con Google" en el contenedor y avisa con el ID token.
export async function renderGoogleButton(
  container: HTMLElement,
  callback: (credential: string) => void,
): Promise<void> {
  await loadScript()
  const id = window.google!.accounts.id
  onCredential = callback
  if (!initialized) {
    id.initialize({
      client_id: config.googleClientId,
      callback: (response) => onCredential?.(response.credential),
      cancel_on_tap_outside: true,
    })
    initialized = true
  }
  id.renderButton(container, { theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with', locale: 'es', width: 280 })
}

// Evita que Google vuelva a entrar solo tras cerrar sesión.
export function disableGoogleAutoSelect() {
  window.google?.accounts.id.disableAutoSelect()
}
