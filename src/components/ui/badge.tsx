import { cn } from '@/lib/utils'

export const Badge = ({
  children,
  tone = 'neutral',
}: {
  children: React.ReactNode
  tone?: 'neutral' | 'teal' | 'amber' | 'green' | 'red'
}) => (
  <span
    className={cn(
      'inline-flex rounded-md px-2 py-0.5 text-xs font-semibold uppercase tracking-wide',
      tone === 'neutral' && 'bg-campus-mist text-campus-muted',
      tone === 'teal' && 'bg-campus-sky text-campus-teal-dark',
      tone === 'amber' && 'bg-amber-100 text-amber-800',
      tone === 'green' && 'bg-emerald-100 text-emerald-800',
      tone === 'red' && 'bg-red-100 text-red-800'
    )}
  >
    {children}
  </span>
)
