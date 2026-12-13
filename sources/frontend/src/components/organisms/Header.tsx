import { faListCheck, faRightFromBracket } from '@fortawesome/free-solid-svg-icons'
import type { User } from '../../types'
import { Button } from '../atoms/Button'
import { Icon } from '../atoms/Icon'
import { UserBadge } from '../molecules/UserBadge'

type Props = { user: User; onSignOut: () => void }

export function Header({ user, onSignOut }: Props) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/75 backdrop-blur-md">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
        <h1 className="flex shrink-0 items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900">
          <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25">
            <Icon icon={faListCheck} />
          </span>
          <span className="hidden sm:inline">Task Manager</span>
        </h1>
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <UserBadge user={user} />
          <span aria-hidden="true" className="h-8 w-px bg-slate-200" />
          <Button variant="ghost" onClick={onSignOut} aria-label="Cerrar sesión" title="Cerrar sesión" className="px-2.5 sm:px-3">
            <Icon icon={faRightFromBracket} />
            <span className="hidden md:inline">Salir</span>
          </Button>
        </div>
      </div>
    </header>
  )
}
