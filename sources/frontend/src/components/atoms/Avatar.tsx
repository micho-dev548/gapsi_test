import { useState } from 'react'

type Props = { src: string; name: string }

// Foto de Google o, si falta o falla, las iniciales del nombre.
export function Avatar({ src, name }: Props) {
  const [failed, setFailed] = useState(false)
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')

  if (src && !failed) {
    return (
      <img
        src={src}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="size-10 rounded-full object-cover ring-2 ring-white outline-2 outline-offset-2 outline-indigo-200"
      />
    )
  }
  return (
    <span className="grid size-10 place-items-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-sm font-semibold text-white ring-2 ring-white outline-2 outline-offset-2 outline-indigo-200">
      {initials || '?'}
    </span>
  )
}
