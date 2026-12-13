import { faTriangleExclamation } from '@fortawesome/free-solid-svg-icons'
import { useEffect, useRef } from 'react'
import { Button } from '../atoms/Button'
import { Icon } from '../atoms/Icon'

type Props = {
  open: boolean
  title: string
  message: string
  confirmLabel: string
  onConfirm: () => void
  onCancel: () => void
}

// Diálogo modal nativo (<dialog>): foco atrapado y Esc para cancelar.
export function ConfirmDialog({ open, title, message, confirmLabel, onConfirm, onCancel }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        onCancel()
      }}
      aria-labelledby="confirm-title"
      className="m-auto w-[min(26rem,calc(100vw-2rem))] animate-slide-down rounded-2xl bg-white p-6 shadow-2xl"
    >
      <div className="flex gap-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-rose-100 text-rose-600">
          <Icon icon={faTriangleExclamation} />
        </span>
        <div className="min-w-0">
          <h2 id="confirm-title" className="font-semibold text-slate-800">
            {title}
          </h2>
          <p className="mt-1 break-words text-sm text-slate-600">{message}</p>
        </div>
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="secondary" onClick={onCancel} autoFocus>
          Cancelar
        </Button>
        <Button variant="danger" onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </dialog>
  )
}
