import type { ToastMessage } from '../../hooks/useToasts'
import { Toast } from '../molecules/Toast'

type Props = { toasts: ToastMessage[]; onClose: (id: number) => void }

export function ToastStack({ toasts, onClose }: Props) {
  return (
    <div aria-live="polite" className="fixed inset-x-4 bottom-4 z-50 flex flex-col gap-2 sm:inset-x-auto sm:right-4 sm:w-96">
      {toasts.map((toast) => (
        <Toast key={toast.id} toast={toast} onClose={onClose} />
      ))}
    </div>
  )
}
