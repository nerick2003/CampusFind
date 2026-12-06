import Link from 'next/link'
import Image from 'next/image'
import type { LostFoundItem } from '@/types'
import { Badge } from '@/components/ui/badge'
import { CalendarIcon, ImageIcon, MapPinIcon } from '@/components/ui/icons'
import { STATUS_LABELS, formatDate, cn } from '@/lib/utils'

const statusTone = (status: string) => {
  if (status === 'returned') return 'green' as const
  if (status === 'claim_pending' || status === 'under_verification') return 'amber' as const
  if (status === 'lost' || status === 'found' || status === 'matching') return 'teal' as const
  return 'neutral' as const
}

export const ItemCard = ({
  item,
  hideSensitive = true,
}: {
  item: LostFoundItem
  hideSensitive?: boolean
}) => {
  const isLost = item.type === 'lost'
  // Status equal to the item type (e.g. "lost" on a lost item) adds no information.
  const showStatus = item.status !== item.type

  return (
    <Link
      href={`/items/${item.id}`}
      className={cn(
        'group flex h-full flex-col overflow-hidden rounded-xl border border-campus-border bg-campus-surface shadow-sm',
        'transition hover:-translate-y-0.5 hover:border-campus-teal/50 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal'
      )}
      aria-label={`View ${item.title}`}
    >
      <div className="relative aspect-[16/9] w-full bg-gradient-to-br from-campus-mist to-campus-sky/70">
        {item.photoUrl ? (
          <Image
            src={item.photoUrl}
            alt={item.title}
            fill
            className="object-cover transition duration-300 group-hover:scale-[1.03]"
            unoptimized
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-1.5 text-campus-muted/70">
            <ImageIcon className="h-7 w-7" />
            <span className="text-xs font-medium">No photo provided</span>
          </div>
        )}
        <span
          className={cn(
            'absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider shadow-sm ring-1',
            isLost
              ? 'bg-rose-50 text-rose-700 ring-rose-200'
              : 'bg-emerald-50 text-emerald-700 ring-emerald-200'
          )}
        >
          {isLost ? 'Lost' : 'Found'}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-1 font-semibold leading-snug text-campus-ink group-hover:text-campus-teal">
            {item.title}
          </h3>
          {showStatus ? (
            <Badge tone={statusTone(item.status)}>
              {STATUS_LABELS[item.status] ?? item.status}
            </Badge>
          ) : null}
        </div>
        <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-campus-muted">
          {item.description || 'No description'}
        </p>

        <div className="mt-auto pt-4">
        <div className="space-y-1.5 border-t border-campus-border/70 pt-3 text-xs text-campus-muted">
          <p className="flex items-center gap-1.5">
            <MapPinIcon className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{item.location}</span>
            <span aria-hidden className="text-campus-border">
              |
            </span>
            <span className="capitalize">{item.category}</span>
          </p>
          <p className="flex items-center gap-1.5">
            <CalendarIcon className="h-3.5 w-3.5 shrink-0" />
            <span>{formatDate(item.dateEvent)}</span>
          </p>
        </div>
        </div>

        {!hideSensitive && item.identifyingMarks ? (
          <p className="mt-2 text-xs text-amber-700">Marks: {item.identifyingMarks}</p>
        ) : null}
      </div>
    </Link>
  )
}
