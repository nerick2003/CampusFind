import type { InputHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string
  error?: string
}

export const Input = ({ label, error, className, id, ...props }: InputProps) => {
  const inputId = id ?? props.name
  return (
    <label className="block space-y-1.5" htmlFor={inputId}>
      <span className="text-sm font-medium text-campus-ink">{label}</span>
      <input
        id={inputId}
        className={cn(
          'w-full rounded-lg border border-campus-border bg-campus-surface px-3 py-2.5 text-base text-campus-ink outline-none ring-campus-teal focus:ring-2',
          className
        )}
        {...props}
      />
      {error ? <span className="text-xs text-red-600">{error}</span> : null}
    </label>
  )
}
