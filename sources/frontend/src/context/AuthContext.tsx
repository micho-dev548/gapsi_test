import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { disableGoogleAutoSelect } from '../services/googleIdentity'
import { clearSession, loadSession, saveSession, tokenExpiresAt } from '../services/session'
import { taskService } from '../services/taskService'
import { ApiError, type User } from '../types'
import { AuthContext, type AuthStatus, type AuthValue } from './auth'

const SESSION_EXPIRED = 'Tu sesión venció. Inicia sesión de nuevo.'

// Restaura la sesión guardada (si el token no venció) antes del primer render.
function restore(): User | null {
  const session = loadSession()
  taskService.setToken(session?.token ?? null)
  return session?.user ?? null
}

// PATTERN: Provider — AuthContext comparte el usuario de Google (nombre, correo) y el ID token
// con toda la app; nadie más guarda la sesión ni decide cuándo cerrarla.
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(restore)
  const [status, setStatus] = useState<AuthStatus>(() => (user ? 'authenticated' : 'anonymous'))
  const [notice, setNotice] = useState<string | null>(null)

  const signOut = useCallback((message?: string) => {
    clearSession()
    taskService.setToken(null)
    disableGoogleAutoSelect()
    setUser(null)
    setStatus('anonymous')
    setNotice(message ?? null)
  }, [])

  const signIn = useCallback(async (credential: string) => {
    setStatus('authenticating')
    setNotice(null)
    try {
      // /login registra al usuario si es nuevo; no hace falta /register.
      const loggedUser = await taskService.login(credential)
      saveSession({ token: credential, user: loggedUser, expiresAt: tokenExpiresAt(credential) })
      setUser(loggedUser)
      setStatus('authenticated')
    } catch (err) {
      taskService.setToken(null)
      setStatus('anonymous')
      setNotice(err instanceof ApiError ? err.message : 'No se pudo iniciar sesión.')
    }
  }, [])

  // Cualquier 401 de la API cierra la sesión y vuelve al login (FR-023).
  useEffect(() => {
    taskService.setUnauthorizedHandler(() => signOut(SESSION_EXPIRED))
    return () => taskService.setUnauthorizedHandler(null)
  }, [signOut])

  const value = useMemo<AuthValue>(
    () => ({ user, status, notice, signIn, signOut }),
    [user, status, notice, signIn, signOut],
  )
  return <AuthContext value={value}>{children}</AuthContext>
}
