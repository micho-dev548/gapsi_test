import type { InputHTMLAttributes } from 'react'

type Props = InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }

export function Input({ invalid = false, className = '', ...props }: Props) {
  return (
    <input
      aria-invalid={invalid}
      className={`w-full rounded-xl border bg-white px-3 py-2 text-sm transition-colors duration-200
        placeholder:text-slate-500 focus:outline-none focus:ring-2
        ${invalid ? 'border-rose-400 focus:ring-rose-300' : 'border-slate-300 hover:border-slate-400 focus:border-indigo-500 focus:ring-indigo-200'}
        ${className}`}
      {...props}
    />
  )
}
