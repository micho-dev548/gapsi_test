import type { ToastMessage } from '../../hooks/useToasts'
import { Toast } from '../molecules/Toast'

type Props = { toasts: ToastMessage[]; onClose: (id: number) => void }

export function ToastStack({ toasts, onClose }: Props) {
  return (
    <div aria-live="polite" className="fixed right-4 bottom-4 z-50 flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2">
      {toasts.map((toast) => (
        <Toast key={toast.id} toast={toast} onClose={onClose} />
      ))}
    </div>
  )
}
