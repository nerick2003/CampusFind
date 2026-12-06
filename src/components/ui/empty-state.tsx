import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

type EmptyStateProps = {
  title: string
  description?: string
  action?: ReactNode
  className?: string
}

export const EmptyState = ({
  title,
  description,
  action,
  className,
}: EmptyStateProps) => {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border border-dashed border-campus-border bg-campus-mist/60 px-6 py-12 text-center',
        className
      )}
    >
      <p className="text-base font-semibold text-campus-ink">{title}</p>
      {description ? (
        <p className="mt-1 max-w-sm text-sm text-campus-muted">{description}</p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}
