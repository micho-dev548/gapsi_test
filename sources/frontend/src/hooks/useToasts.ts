import { useCallback, useEffect, useRef, useState } from 'react'

export type ToastKind = 'error' | 'success' | 'info'
export type ToastMessage = { id: number; kind: ToastKind; text: string }

export const TOAST_MS = 5000

// Avisos no bloqueantes que se cierran solos a los 5 s.
export function useToasts() {
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const nextId = useRef(1)
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>())

  const dismiss = useCallback((id: number) => {
    clearTimeout(timers.current.get(id))
    timers.current.delete(id)
    setToasts((list) => list.filter((t) => t.id !== id))
  }, [])

  const notify = useCallback(
    (text: string, kind: ToastKind = 'error') => {
      const id = nextId.current++
      setToasts((list) => [...list, { id, kind, text }])
      timers.current.set(id, setTimeout(() => dismiss(id), TOAST_MS))
    },
    [dismiss],
  )

  useEffect(() => {
    const pending = timers.current
    return () => pending.forEach(clearTimeout)
  }, [])

  return { toasts, notify, dismiss }
}
