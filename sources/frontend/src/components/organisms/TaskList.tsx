import { faFeatherPointed, faRotateRight } from '@fortawesome/free-solid-svg-icons'
import type { ListStatus } from '../../hooks/useInfiniteTasks'
import type { ApiError, Task } from '../../types'
import { Button } from '../atoms/Button'
import { Icon } from '../atoms/Icon'
import { TaskItem } from '../molecules/TaskItem'
import { TaskSkeleton } from '../molecules/TaskSkeleton'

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
      <div className="flex animate-slide-up flex-col items-center rounded-2xl border-2 border-dashed border-slate-300 bg-white/60 px-6 py-12 text-center">
        <span className="mb-4 grid size-16 animate-float place-items-center rounded-2xl bg-gradient-to-br from-indigo-100 to-emerald-100 text-2xl text-indigo-600 shadow-sm">
          <Icon icon={faFeatherPointed} />
        </span>
        <p className="text-lg font-semibold text-slate-800">Tu lista está en blanco</p>
        <p className="mt-1 max-w-xs text-sm text-slate-600">
          Aún no tienes tareas. Escribe la primera arriba y date el gusto de tacharla después.
        </p>
      </div>
    )
  }

  // Skeletons: 3 en la carga inicial, 2 al pedir la página siguiente.
  const skeletons = status === 'loading' ? (items.length === 0 ? 3 : 2) : 0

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
        {Array.from({ length: skeletons }, (_, i) => (
          <TaskSkeleton key={`skeleton-${i}`} />
        ))}
      </ul>

      {/* Centinela: al entrar en pantalla se pide la siguiente página. */}
      <div ref={sentinelRef} className="h-1" />

      <div className="flex justify-center py-2">
        {status === 'loading' && (
          <p role="status" className="sr-only">
            Cargando tareas…
          </p>
        )}
        {status === 'error' && (
          <div className="flex animate-fade-in flex-col items-center gap-2 text-sm text-rose-700">
            <p>{error?.message ?? 'No se pudieron cargar las tareas.'}</p>
            <Button variant="secondary" onClick={onRetry}>
              <Icon icon={faRotateRight} />
              Reintentar
            </Button>
          </div>
        )}
        {status === 'done' && items.length > 0 && (
          <p className="flex items-center gap-2 text-xs text-slate-500">
            <span aria-hidden="true" className="h-px w-8 bg-slate-300" />
            No hay más tareas
            <span aria-hidden="true" className="h-px w-8 bg-slate-300" />
          </p>
        )}
      </div>
    </section>
  )
}
