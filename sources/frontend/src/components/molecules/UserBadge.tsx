import type { User } from '../../types'
import { Avatar } from '../atoms/Avatar'

export function UserBadge({ user }: { user: User }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar src={user.foto} name={user.nombre} />
      <div className="min-w-0 leading-tight">
        <p className="truncate text-sm font-semibold text-slate-800">{user.nombre}</p>
        <p className="truncate text-xs text-slate-500">{user.email}</p>
      </div>
    </div>
  )
}
