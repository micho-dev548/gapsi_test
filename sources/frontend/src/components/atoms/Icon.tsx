import type { IconDefinition } from '@fortawesome/fontawesome-svg-core'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'

type Props = { icon: IconDefinition; className?: string; spin?: boolean }

export function Icon({ icon, className = '', spin = false }: Props) {
  return <FontAwesomeIcon icon={icon} className={className} spin={spin} aria-hidden="true" />
}
