import { faCircleCheck, faCircleExclamation, faCircleInfo, faXmark } from '@fortawesome/free-solid-svg-icons'
import { TOAST_MS, type ToastMessage } from '../../hooks/useToasts'
import { Icon } from '../atoms/Icon'

const styles = {
  error: { icon: faCircleExclamation, tint: 'bg-rose-100 text-rose-700', bar: 'bg-rose-500' },
  success: { icon: faCircleCheck, tint: 'bg-emerald-100 text-emerald-700', bar: 'bg-emerald-500' },
  info: { icon: faCircleInfo, tint: 'bg-sky-100 text-sky-700', bar: 'bg-sky-500' },
}

type Props = { toast: ToastMessage; onClose: (id: number) => void }

export function Toast({ toast, onClose }: Props) {
  const style = styles[toast.kind]
  return (
    <div
      role={toast.kind === 'error' ? 'alert' : 'status'}
      className="relative flex animate-toast-in items-center gap-3 overflow-hidden rounded-2xl bg-white/95 py-3 pr-3 pl-3 text-sm text-slate-800 shadow-xl shadow-slate-900/10 ring-1 ring-slate-200 backdrop-blur"
    >
      <span className={`grid size-8 shrink-0 place-items-center rounded-full ${style.tint}`}>
        <Icon icon={style.icon} />
      </span>
      <p className="flex-1 font-medium">{toast.text}</p>
      <button
        type="button"
        onClick={() => onClose(toast.id)}
        aria-label="Cerrar aviso"
        className="grid size-8 place-items-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800
          focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
      >
        <Icon icon={faXmark} />
      </button>
      {/* Barra de tiempo restante, sincronizada con el cierre automático. */}
      <span
        aria-hidden="true"
        style={{ animationDuration: `${TOAST_MS}ms` }}
        className={`absolute bottom-0 left-0 h-0.5 w-full origin-left animate-countdown opacity-70 ${style.bar}`}
      />
    </div>
  )
}
