import { faCheck } from '@fortawesome/free-solid-svg-icons'
import { Icon } from './Icon'

type Props = {
  checked: boolean
  disabled?: boolean
  label: string
  onChange: (checked: boolean) => void
}

// Checkbox circular accesible (role="checkbox" nativo vía input oculto).
export function Checkbox({ checked, disabled = false, label, onChange }: Props) {
  return (
    <label className={`relative inline-flex shrink-0 ${disabled ? 'cursor-wait' : 'cursor-pointer'}`}>
      <input
        type="checkbox"
        className="peer sr-only"
        checked={checked}
        disabled={disabled}
        aria-label={label}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span
        className={`grid size-6 place-items-center rounded-full border-2 transition-all duration-200
          peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-300
          ${checked ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-slate-300 bg-white text-transparent hover:border-emerald-400'}`}
      >
        <Icon icon={faCheck} className={`text-xs transition-transform duration-200 ${checked ? 'scale-100' : 'scale-0'}`} />
      </span>
    </label>
  )
}
