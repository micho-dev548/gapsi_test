import { faListCheck } from '@fortawesome/free-solid-svg-icons'
import { useEffect, useRef, useState } from 'react'
import { Icon } from '../components/atoms/Icon'
import { Spinner } from '../components/atoms/Spinner'
import { Alert } from '../components/molecules/Alert'
import { useAuth } from '../hooks/useAuth'
import { missingConfig } from '../services/config'
import { renderGoogleButton } from '../services/googleIdentity'

export function LoginPage() {
  const { status, notice, signIn } = useAuth()
  const buttonRef = useRef<HTMLDivElement>(null)
  const [gisError, setGisError] = useState<string | null>(null)
  const configOk = missingConfig.length === 0

  useEffect(() => {
    if (!configOk || !buttonRef.current) return
    renderGoogleButton(buttonRef.current, (credential) => void signIn(credential)).catch(() =>
      setGisError('No se pudo cargar el inicio de sesión de Google. Revisa tu conexión.'),
    )
  }, [configOk, signIn])

  return (
    <main className="grid min-h-screen place-items-center bg-gradient-to-br from-indigo-50 via-slate-100 to-emerald-50 px-4">
      <section className="w-full max-w-sm animate-fade-in rounded-2xl bg-white p-8 text-center shadow-xl ring-1 ring-slate-200">
        <span className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-indigo-600 text-2xl text-white shadow-md">
          <Icon icon={faListCheck} />
        </span>
        <h1 className="text-2xl font-bold text-slate-800">Task Manager</h1>
        <p className="mt-1 mb-6 text-sm text-slate-500">Inicia sesión para ver y organizar tus tareas.</p>

        {configOk ? (
          <div className="flex min-h-11 flex-col items-center justify-center gap-3">
            <div ref={buttonRef} className={status === 'authenticating' ? 'hidden' : ''} />
            {status === 'authenticating' && <Spinner label="Ingresando…" />}
          </div>
        ) : (
          <Alert>
            Configuración incompleta: falta {missingConfig.join(' y ')} en el archivo <code>.env</code>.
          </Alert>
        )}

        {(notice || gisError) && <Alert>{notice ?? gisError}</Alert>}
      </section>
    </main>
  )
}

