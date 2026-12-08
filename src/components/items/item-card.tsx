import Link from 'next/link'
import Image from 'next/image'
import type { LostFoundItem } from '@/types'
import { Badge } from '@/components/ui/badge'
import { CalendarIcon, ImageIcon, MapPinIcon, TagIcon } from '@/components/ui/icons'
import { STATUS_LABELS, formatDate, cn } from '@/lib/utils'

const statusTone = (status: string) => {
  if (status === 'returned') return 'green' as const
  if (status === 'claim_pending' || status === 'under_verification') return 'amber' as const
  if (status === 'lost' || status === 'found' || status === 'matching') return 'teal' as const
  return 'neutral' as const
}

const TypePill = ({ isLost, className }: { isLost: boolean; className?: string }) => (
  <span
    className={cn(
      'rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider shadow-sm ring-1',
      isLost
        ? 'bg-rose-50 text-rose-700 ring-rose-200'
        : 'bg-emerald-50 text-emerald-700 ring-emerald-200',
      className
    )}
  >
    {isLost ? 'Lost' : 'Found'}
  </span>
)

const Photo = ({ item, iconClass }: { item: LostFoundItem; iconClass: string }) =>
  item.photoUrl ? (
    <Image
      src={item.photoUrl}
      alt={item.title}
      fill
      className="object-cover transition duration-300 group-hover:scale-[1.03]"
      unoptimized
    />
  ) : (
    <div className="flex h-full flex-col items-center justify-center gap-1.5 text-campus-muted/70">
      <ImageIcon className={iconClass} />
      <span className="hidden text-xs font-medium sm:block">No photo</span>
    </div>
  )

const cardLinkClass = cn(
  'group overflow-hidden rounded-xl border border-campus-border bg-campus-surface shadow-sm',
  'transition active:scale-[0.985] hover:-translate-y-0.5 hover:border-campus-teal/50 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal'
)

export const ItemCard = ({
  item,
  hideSensitive = true,
  layout = 'grid',
}: {
  item: LostFoundItem
  hideSensitive?: boolean
  layout?: 'grid' | 'list'
}) => {
  const isLost = item.type === 'lost'
  // Status equal to the item type (e.g. "lost" on a lost item) adds no information.
  const showStatus = item.status !== item.type
  const statusBadge = showStatus ? (
    <Badge tone={statusTone(item.status)}>{STATUS_LABELS[item.status] ?? item.status}</Badge>
  ) : null
  const marks =
    !hideSensitive && item.identifyingMarks ? (
      <p className="mt-2 text-xs text-amber-700">Marks: {item.identifyingMarks}</p>
    ) : null

  if (layout === 'list') {
    return (
      <Link
        href={`/items/${item.id}`}
        className={cn(cardLinkClass, 'flex items-stretch')}
        aria-label={`View ${item.title}`}
      >
        <div className="relative w-24 shrink-0 bg-gradient-to-br from-campus-mist to-campus-sky/70 sm:w-40">
          <Photo item={item} iconClass="h-6 w-6" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5 p-3 sm:p-4">
          <div className="flex flex-wrap items-center gap-2">
            <TypePill isLost={isLost} className="shadow-none" />
            {statusBadge}
          </div>
          <h3 className="line-clamp-1 font-semibold leading-snug text-campus-ink group-hover:text-campus-teal">
            {item.title}
          </h3>
          <p className="line-clamp-1 text-sm text-campus-muted sm:line-clamp-2">
            {item.description || 'No description'}
          </p>
          <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-campus-muted">
            <span className="flex min-w-0 items-center gap-1.5">
              <MapPinIcon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{item.location}</span>
            </span>
            <span className="flex items-center gap-1.5 capitalize">
              <TagIcon className="h-3.5 w-3.5 shrink-0" />
              {item.category}
            </span>
            <span className="flex items-center gap-1.5">
              <CalendarIcon className="h-3.5 w-3.5 shrink-0" />
              {formatDate(item.dateEvent)}
            </span>
          </div>
          {marks}
        </div>
      </Link>
    )
  }

  return (
    <Link
      href={`/items/${item.id}`}
      className={cn(cardLinkClass, 'flex h-full flex-col')}
      aria-label={`View ${item.title}`}
    >
      <div className="relative aspect-[16/9] w-full bg-gradient-to-br from-campus-mist to-campus-sky/70">
        <Photo item={item} iconClass="h-7 w-7" />
        <TypePill isLost={isLost} className="absolute left-3 top-3" />
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-1 font-semibold leading-snug text-campus-ink group-hover:text-campus-teal">
            {item.title}
          </h3>
          {statusBadge}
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

        {marks}
      </div>
    </Link>
  )
}

export const ItemCardSkeleton = ({ layout = 'grid' }: { layout?: 'grid' | 'list' }) =>
  layout === 'list' ? (
    <div className="flex animate-pulse overflow-hidden rounded-xl border border-campus-border bg-campus-surface">
      <div className="h-28 w-24 shrink-0 bg-campus-mist sm:w-40" />
      <div className="flex-1 space-y-2.5 p-4">
        <div className="h-4 w-16 rounded-full bg-campus-mist" />
        <div className="h-4 w-1/2 rounded bg-campus-mist" />
        <div className="h-3 w-3/4 rounded bg-campus-mist" />
      </div>
    </div>
  ) : (
    <div className="animate-pulse overflow-hidden rounded-xl border border-campus-border bg-campus-surface">
      <div className="aspect-[16/9] bg-campus-mist" />
      <div className="space-y-2.5 p-4">
        <div className="h-4 w-2/3 rounded bg-campus-mist" />
        <div className="h-3 w-full rounded bg-campus-mist" />
        <div className="h-3 w-1/2 rounded bg-campus-mist" />
      </div>
    </div>
  )
