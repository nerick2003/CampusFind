import Link from 'next/link'
import Image from 'next/image'
import type { LostFoundItem } from '@/types'
import { Badge } from '@/components/ui/badge'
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
  return (
    <Link
      href={`/items/${item.id}`}
      className={cn(
        'group block overflow-hidden rounded-xl border border-campus-border bg-white shadow-sm',
        'transition hover:border-campus-teal/60 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal'
      )}
      aria-label={`View ${item.title}`}
    >
      <div className="relative h-40 w-full bg-campus-mist">
        {item.photoUrl ? (
          <Image
            src={item.photoUrl}
            alt={item.title}
            fill
            className="object-cover transition duration-300 group-hover:scale-[1.02]"
            unoptimized
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-campus-muted">
            No photo
          </div>
        )}
      </div>
      <div className="space-y-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold leading-snug text-campus-ink group-hover:text-campus-teal">
            {item.title}
          </h3>
          <Badge tone={statusTone(item.status)}>
            {STATUS_LABELS[item.status] ?? item.status}
          </Badge>
        </div>
        <p className="line-clamp-2 text-sm leading-relaxed text-campus-muted">
          {item.description}
        </p>
        <div className="flex flex-wrap gap-2 text-xs text-campus-muted">
          <span className="capitalize">{item.type}</span>
          <span aria-hidden>·</span>
          <span className="capitalize">{item.category}</span>
          <span aria-hidden>·</span>
          <span>{item.location}</span>
        </div>
        <p className="text-xs text-campus-muted">{formatDate(item.dateEvent)}</p>
        {!hideSensitive && item.identifyingMarks ? (
          <p className="text-xs text-amber-700">Marks: {item.identifyingMarks}</p>
        ) : null}
      </div>
    </Link>
  )
}
