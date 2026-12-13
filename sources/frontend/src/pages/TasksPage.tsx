import { useCallback, useState } from 'react'
import { TaskForm } from '../components/molecules/TaskForm'
import { ConfirmDialog } from '../components/organisms/ConfirmDialog'
import { Header } from '../components/organisms/Header'
import { TaskList } from '../components/organisms/TaskList'
import { ToastStack } from '../components/organisms/ToastStack'
import { AppLayout } from '../components/templates/AppLayout'
import { useAuth } from '../hooks/useAuth'
import { useInfiniteTasks } from '../hooks/useInfiniteTasks'
import { useToasts } from '../hooks/useToasts'
import { taskService } from '../services/taskService'
import { ApiError, type CreateTaskInput, type Task, type User } from '../types'

const LEAVE_MS = 200

export function TasksPage({ user }: { user: User }) {
  const { signOut } = useAuth()
  const { items, status, error, sentinelRef, retry, prepend, replace, remove } = useInfiniteTasks()
  const { toasts, notify, dismiss } = useToasts()
  const [busyIds, setBusyIds] = useState<ReadonlySet<string>>(new Set())
  const [leavingIds, setLeavingIds] = useState<ReadonlySet<string>>(new Set())
  const [toDelete, setToDelete] = useState<Task | null>(null)

  const setBusy = useCallback((id: string, busy: boolean) => {
    setBusyIds((prev) => {
      const next = new Set(prev)
      if (busy) next.add(id)
      else next.delete(id)
      return next
    })
  }, [])

  // Quita la tarea con una transición corta de salida.
  const removeAnimated = useCallback(
    (id: string) => {
      setLeavingIds((prev) => new Set(prev).add(id))
      setTimeout(() => {
        remove(id)
        setLeavingIds((prev) => {
          const next = new Set(prev)
          next.delete(id)
          return next
        })
      }, LEAVE_MS)
    },
    [remove],
  )

  // Reacción común a errores de la API (FR-023 a FR-025).
  const handleError = useCallback(
    (err: unknown, taskId?: string) => {
      if (!(err instanceof ApiError)) {
        notify('Ocurrió un error inesperado.')
        return
      }
      if (err.status === 401) return // AuthContext ya cerró la sesión.
      if (taskId && (err.code === 'NOT_FOUND' || err.code === 'TASK_DELETED')) removeAnimated(taskId)
      notify(err.message)
    },
    [notify, removeAnimated],
  )

  const handleCreate = useCallback(
    async (input: CreateTaskInput): Promise<string | null | undefined> => {
      try {
        prepend(await taskService.createTask(input))
        notify('Tarea creada.', 'success')
        return null
      } catch (err) {
        if (err instanceof ApiError && err.code === 'VALIDATION_ERROR') return err.message
        handleError(err)
        return undefined
      }
    },
    [prepend, notify, handleError],
  )

  // Cambio optimista: se ve al instante y se revierte si la API falla.
  const handleToggle = useCallback(
    async (task: Task, completada: boolean) => {
      setBusy(task.id, true)
      replace({ ...task, completada })
      try {
        replace(await taskService.toggleTask(task.id, completada))
      } catch (err) {
        replace(task)
        handleError(err, task.id)
      } finally {
        setBusy(task.id, false)
      }
    },
    [replace, handleError, setBusy],
  )

  const confirmDelete = useCallback(async () => {
    const task = toDelete
    if (!task) return
    setToDelete(null)
    setBusy(task.id, true)
    try {
      await taskService.deleteTask(task.id)
      removeAnimated(task.id)
      notify('Tarea eliminada.', 'success')
    } catch (err) {
      handleError(err, task.id)
    } finally {
      setBusy(task.id, false)
    }
  }, [toDelete, setBusy, removeAnimated, notify, handleError])

  return (
    <AppLayout header={<Header user={user} onSignOut={() => signOut()} />}>
      <div className="animate-fade-in">
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Hola, {user.nombre.split(' ')[0] || 'de nuevo'}
        </h2>
        <p className="mt-1 text-sm text-slate-600">¿Qué vamos a sacar adelante hoy?</p>
      </div>
      <TaskForm onCreate={handleCreate} />
      <TaskList
        items={items}
        status={status}
        error={error}
        busyIds={busyIds}
        leavingIds={leavingIds}
        sentinelRef={sentinelRef}
        onRetry={retry}
        onToggle={handleToggle}
        onDelete={setToDelete}
      />
      <ConfirmDialog
        open={toDelete !== null}
        title="¿Eliminar tarea?"
        message={toDelete ? `"${toDelete.titulo}" dejará de verse en tu lista.` : ''}
        confirmLabel="Eliminar"
        onConfirm={() => void confirmDelete()}
        onCancel={() => setToDelete(null)}
      />
      <ToastStack toasts={toasts} onClose={dismiss} />
    </AppLayout>
  )
}
