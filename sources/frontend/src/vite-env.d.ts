/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_GOOGLE_CLIENT_ID?: string
  readonly VITE_API_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

// Tipos mínimos de Google Identity Services (script externo, sin paquete npm).
interface GoogleCredentialResponse {
  credential: string
}

interface GoogleButtonOptions {
  theme?: 'outline' | 'filled_blue' | 'filled_black'
  size?: 'large' | 'medium' | 'small'
  text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin'
  shape?: 'rectangular' | 'pill' | 'circle' | 'square'
  locale?: string
  width?: number
}

interface Window {
  google?: {
    accounts: {
      id: {
        initialize(options: {
          client_id: string
          callback: (response: GoogleCredentialResponse) => void
          auto_select?: boolean
          cancel_on_tap_outside?: boolean
        }): void
        renderButton(parent: HTMLElement, options: GoogleButtonOptions): void
        disableAutoSelect(): void
      }
    }
  }
}
