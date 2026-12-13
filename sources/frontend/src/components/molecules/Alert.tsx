import { faTriangleExclamation } from '@fortawesome/free-solid-svg-icons'
import type { ReactNode } from 'react'
import { Icon } from '../atoms/Icon'

export function Alert({ children }: { children: ReactNode }) {
  return (
    <p
      role="alert"
      className="mt-4 flex animate-slide-down items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-left text-sm text-amber-800 ring-1 ring-amber-200"
    >
      <Icon icon={faTriangleExclamation} className="mt-0.5" />
      <span>{children}</span>
    </p>
  )
}
