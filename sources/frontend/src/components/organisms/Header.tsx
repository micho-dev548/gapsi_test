import { faListCheck, faRightFromBracket } from '@fortawesome/free-solid-svg-icons'
import type { User } from '../../types'
import { Button } from '../atoms/Button'
import { Icon } from '../atoms/Icon'
import { UserBadge } from '../molecules/UserBadge'

type Props = { user: User; onSignOut: () => void }

export function Header({ user, onSignOut }: Props) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/80 backdrop-blur">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-3">
        <h1 className="flex shrink-0 items-center gap-2 text-lg font-bold text-slate-800">
          <Icon icon={faListCheck} className="text-indigo-600" />
          <span className="hidden sm:inline">Task Manager</span>
        </h1>
        <div className="flex min-w-0 items-center gap-3">
          <UserBadge user={user} />
          <Button variant="ghost" onClick={onSignOut} aria-label="Cerrar sesión" title="Cerrar sesión">
            <Icon icon={faRightFromBracket} />
            <span className="hidden sm:inline">Cerrar sesión</span>
          </Button>
        </div>
      </div>
    </header>
  )
}
