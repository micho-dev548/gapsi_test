import { Skeleton } from '../atoms/Skeleton'

// Silueta de una tarjeta de tarea mientras llega la página.
export function TaskSkeleton() {
  return (
    <li aria-hidden="true" className="flex items-start gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200">
      <Skeleton className="size-6 shrink-0 rounded-full" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-3 w-full" />
        <div className="flex gap-3 pt-1">
          <Skeleton className="h-3 w-12" />
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-10" />
        </div>
      </div>
    </li>
  )
}
