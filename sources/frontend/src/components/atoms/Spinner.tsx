import { faCircleNotch } from '@fortawesome/free-solid-svg-icons'
import { Icon } from './Icon'

export function Spinner({ label = 'Cargando…' }: { label?: string }) {
  return (
    <span role="status" className="inline-flex items-center gap-2 text-sm text-slate-600">
      <Icon icon={faCircleNotch} spin />
      {label}
    </span>
  )
}
