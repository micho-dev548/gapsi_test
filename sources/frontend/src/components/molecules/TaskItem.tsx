import { faCalendar, faClock, faTrashCan } from '@fortawesome/free-solid-svg-icons'
import type { Task } from '../../types'
import { formatDate } from '../../utils/formatDate'
import { formatTime } from '../../utils/formatTime'
import { shortId } from '../../utils/shortId'
import { Checkbox } from '../atoms/Checkbox'
import { Icon } from '../atoms/Icon'

type Props = {
  task: Task
  busy: boolean
  leaving: boolean
  onToggle: (task: Task, completada: boolean) => void
  onDelete: (task: Task) => void
}

export function TaskItem({ task, busy, leaving, onToggle, onDelete }: Props) {
  return (
    <li
      className={`group flex animate-fade-in items-start gap-3 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200
        transition-all duration-200 hover:shadow-md
        ${leaving ? 'scale-95 opacity-0' : 'scale-100 opacity-100'}
        ${task.completada ? 'bg-slate-50' : ''}`}
    >
      <div className="pt-0.5">
        <Checkbox
          checked={task.completada}
          disabled={busy}
          label={task.completada ? `Marcar "${task.titulo}" como pendiente` : `Marcar "${task.titulo}" como completada`}
          onChange={(checked) => onToggle(task, checked)}
        />
      </div>

      <div className="min-w-0 flex-1">
        <h3
          className={`break-words font-medium transition-colors duration-200
            ${task.completada ? 'text-slate-400 line-through' : 'text-slate-800'}`}
        >
          {task.titulo}
        </h3>
        {task.descripcion && (
          <p
            className={`mt-1 break-words whitespace-pre-line text-sm transition-colors duration-200
              ${task.completada ? 'text-slate-400 line-through' : 'text-slate-600'}`}
          >
            {task.descripcion}
          </p>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
          <span title={task.id} className="font-mono">#{shortId(task.id)}</span>
          <span className="inline-flex items-center gap-1">
            <Icon icon={faCalendar} />
            {formatDate(task.creadoEn)}
          </span>
          <span className="inline-flex items-center gap-1">
            <Icon icon={faClock} />
            {formatTime(task.creadoEn)}
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onDelete(task)}
        disabled={busy}
        aria-label={`Eliminar "${task.titulo}"`}
        title="Eliminar"
        className="rounded-lg p-2 text-slate-400 transition-all duration-200 hover:bg-rose-50 hover:text-rose-600
          focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-300 disabled:opacity-40
          sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
      >
        <Icon icon={faTrashCan} />
      </button>
    </li>
  )
}
