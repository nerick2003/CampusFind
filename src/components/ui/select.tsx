import type { SelectHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string
  options: Array<{ value: string; label: string }>
  error?: string
}

export const Select = ({
  label,
  options,
  error,
  className,
  id,
  ...props
}: SelectProps) => {
  const inputId = id ?? props.name
  return (
    <label className="block space-y-1.5" htmlFor={inputId}>
      <span className="text-sm font-medium text-campus-ink">{label}</span>
      <select
        id={inputId}
        className={cn(
          'w-full rounded-lg border border-campus-border bg-campus-surface px-3 py-2.5 text-base text-campus-ink outline-none ring-campus-teal focus:ring-2',
          className
        )}
        {...props}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error ? <span className="text-xs text-red-600">{error}</span> : null}
    </label>
  )
}
