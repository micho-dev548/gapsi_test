import { faBolt, faCircleCheck, faListCheck, faShieldHalved } from '@fortawesome/free-solid-svg-icons'
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core'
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
    <main className="relative grid min-h-screen place-items-center overflow-hidden bg-slate-950 px-4 py-10">
      {/* Fondo de marca: halos de color difuminados (decorativos). */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -top-32 -left-24 size-96 rounded-full bg-indigo-600/40 blur-3xl" />
        <div className="absolute -right-24 -bottom-32 size-96 rounded-full bg-emerald-500/25 blur-3xl" />
        <div className="absolute top-1/3 left-1/2 size-72 -translate-x-1/2 rounded-full bg-violet-600/20 blur-3xl" />
      </div>

      <section className="relative w-full max-w-sm animate-slide-up rounded-3xl bg-white p-8 text-center shadow-2xl shadow-black/40 ring-1 ring-white/10">
        <span className="mx-auto mb-5 grid size-16 animate-float place-items-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-2xl text-white shadow-lg shadow-indigo-500/40">
          <Icon icon={faListCheck} />
        </span>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Task Manager</h1>
        <p className="mt-1 text-sm text-slate-600">Tus pendientes, claros y en orden.</p>

        <ul className="my-6 space-y-2 text-left text-sm text-slate-700">
          <Feature icon={faCircleCheck} tint="bg-emerald-100 text-emerald-700" text="Crea, completa y tacha tareas al instante" />
          <Feature icon={faBolt} tint="bg-amber-100 text-amber-700" text="Tu lista carga sola mientras haces scroll" />
          <Feature icon={faShieldHalved} tint="bg-indigo-100 text-indigo-700" text="Acceso seguro con tu cuenta de Google" />
        </ul>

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

// Beneficio breve con ícono en la tarjeta de acceso.
function Feature({ icon, tint, text }: { icon: IconDefinition; tint: string; text: string }) {
  return (
    <li className="flex items-center gap-3">
      <span className={`grid size-7 shrink-0 place-items-center rounded-lg text-xs ${tint}`}>
        <Icon icon={icon} />
      </span>
      {text}
    </li>
  )
}
