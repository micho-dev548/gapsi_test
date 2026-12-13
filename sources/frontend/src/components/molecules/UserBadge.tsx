import type { User } from '../../types'
import { Avatar } from '../atoms/Avatar'

// Nombre como dato principal y correo como secundario, junto a la foto.
export function UserBadge({ user }: { user: User }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <div className="min-w-0 text-right leading-tight">
        <p className="truncate text-sm font-semibold text-slate-900">{user.nombre}</p>
        <p className="truncate text-xs text-slate-600">{user.email}</p>
      </div>
      <Avatar src={user.foto} name={user.nombre} />
    </div>
  )
}
