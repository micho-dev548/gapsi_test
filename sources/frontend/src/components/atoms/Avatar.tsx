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
        className="size-9 rounded-full object-cover ring-2 ring-white"
      />
    )
  }
  return (
    <span className="grid size-9 place-items-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-700 ring-2 ring-white">
      {initials || '?'}
    </span>
  )
}
