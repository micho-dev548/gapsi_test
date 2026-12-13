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
      className={`group relative flex animate-slide-up items-start gap-3 overflow-hidden rounded-2xl p-4 pl-5 shadow-sm ring-1
        transition-all duration-300 ease-out focus-within:ring-2 focus-within:ring-indigo-300
        motion-safe:hover:-translate-y-0.5 hover:shadow-md
        ${leaving ? 'scale-95 opacity-0' : 'scale-100 opacity-100'}
        ${task.completada ? 'bg-emerald-50/50 ring-emerald-100 hover:ring-emerald-200' : 'bg-white ring-slate-200 hover:ring-indigo-200'}`}
    >
      {/* Acento lateral: índigo pendiente, esmeralda completada. */}
      <span
        aria-hidden="true"
        className={`absolute inset-y-0 left-0 w-1 transition-colors duration-300
          ${task.completada ? 'bg-emerald-400' : 'bg-indigo-500/70 group-hover:bg-indigo-500'}`}
      />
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
          className={`break-words font-medium decoration-2 transition-all duration-300
            ${task.completada ? 'text-slate-500 line-through decoration-emerald-500/70' : 'text-slate-800 decoration-transparent'}`}
        >
          {task.titulo}
        </h3>
        {task.descripcion && (
          <p
            className={`mt-1 break-words whitespace-pre-line text-sm transition-all duration-300
              ${task.completada ? 'text-slate-500 line-through decoration-emerald-500/50' : 'text-slate-600 decoration-transparent'}`}
          >
            {task.descripcion}
          </p>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
          <span title={task.id} className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-600">
            #{shortId(task.id)}
          </span>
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
        className="rounded-lg p-2 text-slate-500 transition-all duration-200 hover:bg-rose-50 hover:text-rose-600
          focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:opacity-40
          sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
      >
        <Icon icon={faTrashCan} />
      </button>
    </li>
  )
}
