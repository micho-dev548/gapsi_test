import { faCircleCheck, faCircleExclamation, faCircleInfo, faXmark } from '@fortawesome/free-solid-svg-icons'
import type { ToastMessage } from '../../hooks/useToasts'
import { Icon } from '../atoms/Icon'

const styles = {
  error: { box: 'border-rose-200 bg-rose-50 text-rose-800', icon: faCircleExclamation },
  success: { box: 'border-emerald-200 bg-emerald-50 text-emerald-800', icon: faCircleCheck },
  info: { box: 'border-sky-200 bg-sky-50 text-sky-800', icon: faCircleInfo },
}

type Props = { toast: ToastMessage; onClose: (id: number) => void }

export function Toast({ toast, onClose }: Props) {
  const style = styles[toast.kind]
  return (
    <div
      role={toast.kind === 'error' ? 'alert' : 'status'}
      className={`flex animate-slide-down items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg ${style.box}`}
    >
      <Icon icon={style.icon} className="mt-0.5" />
      <p className="flex-1">{toast.text}</p>
      <button
        type="button"
        onClick={() => onClose(toast.id)}
        aria-label="Cerrar aviso"
        className="opacity-60 transition-opacity hover:opacity-100"
      >
        <Icon icon={faXmark} />
      </button>
    </div>
  )
}
