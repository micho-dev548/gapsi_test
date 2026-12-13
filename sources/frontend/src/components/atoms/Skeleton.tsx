// Bloque gris con brillo para indicar contenido en carga (decorativo).
export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`block animate-shimmer rounded-md bg-[linear-gradient(90deg,var(--color-slate-200)_25%,var(--color-slate-100)_50%,var(--color-slate-200)_75%)] bg-[length:200%_100%] ${className}`}
    />
  )
}
