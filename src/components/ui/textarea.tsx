import type { TextareaHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string
  error?: string
}

export const Textarea = ({
  label,
  error,
  className,
  id,
  ...props
}: TextareaProps) => {
  const inputId = id ?? props.name
  return (
    <label className="block space-y-1.5" htmlFor={inputId}>
      <span className="text-sm font-medium text-campus-ink">{label}</span>
      <textarea
        id={inputId}
        className={cn(
          'min-h-28 w-full rounded-lg border border-campus-border bg-campus-surface px-3 py-2.5 text-base text-campus-ink outline-none ring-campus-teal focus:ring-2',
          className
        )}
        {...props}
      />
      {error ? <span className="text-xs text-red-600">{error}</span> : null}
    </label>
  )
}
