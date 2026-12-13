import { useCallback, useEffect, useRef, useState } from 'react'
import { taskService } from '../services/taskService'
import { ApiError, type Task } from '../types'

const PAGE_SIZE = 10

export type ListStatus = 'idle' | 'loading' | 'error' | 'done'

// PATTERN: Custom Hook — encapsula la paginación por cursor y el scroll infinito con
// IntersectionObserver; la página solo recibe items, estado y el ref del centinela.
export function useInfiniteTasks() {
  const [items, setItems] = useState<Task[]>([])
  const [status, setStatus] = useState<ListStatus>('idle')
  const [error, setError] = useState<ApiError | null>(null)
  const [sentinel, setSentinel] = useState<Element | null>(null)
  const cursor = useRef<string | null>(null)
  const loading = useRef(false)

  const loadMore = useCallback(async () => {
    if (loading.current) return
    loading.current = true
    setStatus('loading')
    try {
      const page = await taskService.listTasks({ cursor: cursor.current, limit: PAGE_SIZE })
      cursor.current = page.nextCursor
      // Fusiona por id para no duplicar tareas recién creadas.
      setItems((prev) => {
        const seen = new Set(prev.map((t) => t.id))
        return [...prev, ...page.items.filter((t) => !seen.has(t.id))]
      })
      setStatus(page.nextCursor ? 'idle' : 'done')
      setError(null)
    } catch (err) {
      const apiError = err instanceof ApiError ? err : new ApiError(0, 'NETWORK_ERROR', 'Error inesperado.')
      if (apiError.code === 'INVALID_CURSOR') {
        // Cursor rechazado: se recarga desde la primera página (FR-026).
        cursor.current = null
        setItems([])
        setStatus('idle')
      } else {
        setError(apiError)
        setStatus('error')
      }
    } finally {
      loading.current = false
    }
  }, [])

  // Se recrea el observer en cada página: si el centinela sigue visible, pide la siguiente.
  useEffect(() => {
    if (!sentinel || status !== 'idle') return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) void loadMore()
      },
      { rootMargin: '200px' },
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [sentinel, status, loadMore])

  const retry = useCallback(() => void loadMore(), [loadMore])
  const prepend = useCallback((task: Task) => setItems((prev) => [task, ...prev.filter((t) => t.id !== task.id)]), [])
  const replace = useCallback((task: Task) => setItems((prev) => prev.map((t) => (t.id === task.id ? task : t))), [])
  const remove = useCallback((id: string) => setItems((prev) => prev.filter((t) => t.id !== id)), [])

  return { items, status, error, sentinelRef: setSentinel, retry, prepend, replace, remove }
}
