import type { ReactNode } from 'react'

type Props = { header: ReactNode; children: ReactNode }

export function AppLayout({ header, children }: Props) {
  return (
    <div className="min-h-screen">
      {header}
      <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6 sm:py-8">{children}</main>
    </div>
  )
}
