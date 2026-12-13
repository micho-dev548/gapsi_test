import { faClipboardList, faRotateRight } from '@fortawesome/free-solid-svg-icons'
import type { ListStatus } from '../../hooks/useInfiniteTasks'
import type { ApiError, Task } from '../../types'
import { Button } from '../atoms/Button'
import { Icon } from '../atoms/Icon'
import { Spinner } from '../atoms/Spinner'
import { TaskItem } from '../molecules/TaskItem'

type Props = {
  items: Task[]
  status: ListStatus
  error: ApiError | null
  busyIds: ReadonlySet<string>
  leavingIds: ReadonlySet<string>
  sentinelRef: (node: Element | null) => void
  onRetry: () => void
  onToggle: (task: Task, completada: boolean) => void
  onDelete: (task: Task) => void
}

export function TaskList(props: Props) {
  const { items, status, error, busyIds, leavingIds, sentinelRef, onRetry, onToggle, onDelete } = props

  if (status === 'done' && items.length === 0) {
    return (
      <div className="animate-fade-in rounded-xl border-2 border-dashed border-slate-300 p-10 text-center text-slate-500">
        <Icon icon={faClipboardList} className="mb-3 text-4xl text-slate-300" />
        <p className="font-medium">Aún no tienes tareas.</p>
        <p className="text-sm">Crea la primera con el formulario de arriba.</p>
      </div>
    )
  }

  return (
    <section aria-label="Tus tareas">
      <ul className="flex flex-col gap-3">
        {items.map((task) => (
          <TaskItem
            key={task.id}
            task={task}
            busy={busyIds.has(task.id)}
            leaving={leavingIds.has(task.id)}
            onToggle={onToggle}
            onDelete={onDelete}
          />
        ))}
      </ul>

      {/* Centinela: al entrar en pantalla se pide la siguiente página. */}
      <div ref={sentinelRef} className="h-1" />

      <div className="flex justify-center py-4">
        {status === 'loading' && <Spinner label="Cargando tareas…" />}
        {status === 'error' && (
          <div className="flex animate-fade-in flex-col items-center gap-2 text-sm text-rose-700">
            <p>{error?.message ?? 'No se pudieron cargar las tareas.'}</p>
            <Button variant="secondary" onClick={onRetry}>
              <Icon icon={faRotateRight} />
              Reintentar
            </Button>
          </div>
        )}
        {status === 'done' && items.length > 0 && <p className="text-xs text-slate-400">No hay más tareas.</p>}
      </div>
    </section>
  )
}
