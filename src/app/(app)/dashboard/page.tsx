'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useAuth } from '@/contexts/auth-context'
import { listItems } from '@/lib/services/items'
import { listNotifications } from '@/lib/services/notifications'
import { ItemCard } from '@/components/items/item-card'
import { AssistantHero } from '@/components/dashboard/assistant-hero'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/ui/empty-state'
import { LinkButton } from '@/components/ui/button'
import {
  ArrowRightIcon,
  BellIcon,
  ImageIcon,
  MapPinIcon,
  PackageIcon,
  PlusIcon,
  SearchIcon,
  ShieldCheckIcon,
} from '@/components/ui/icons'
import { STATUS_LABELS, cn, formatDate } from '@/lib/utils'
import type { AppNotification, LostFoundItem } from '@/types'

const CLOSED_STATUSES = new Set(['returned', 'archived'])

export default function DashboardPage() {
  const { profile } = useAuth()
  const [myItems, setMyItems] = useState<LostFoundItem[]>([])
  const [recent, setRecent] = useState<LostFoundItem[]>([])
  const [notices, setNotices] = useState<AppNotification[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!profile) return
    const load = async () => {
      try {
        const [mine, all, notes] = await Promise.all([
          listItems({ reporterId: profile.uid }),
          listItems(),
          listNotifications(profile.uid),
        ])
        setMyItems(mine)
        setRecent(all.slice(0, 8))
        setNotices(notes.filter((n) => !n.read))
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load dashboard')
      } finally {
        setLoading(false)
      }
    }
    void load()
  }, [profile])

  const firstName = profile?.name?.trim().split(/\s+/)[0] ?? ''
  const openCount = myItems.filter((i) => !CLOSED_STATUSES.has(i.status)).length
  const returnedCount = myItems.filter((i) => i.status === 'returned').length

  const stats = [
    { label: 'My reports', value: myItems.length, icon: PackageIcon },
    { label: 'Open cases', value: openCount, icon: SearchIcon },
    { label: 'Returned', value: returnedCount, icon: ShieldCheckIcon },
    { label: 'Unread alerts', value: notices.length, icon: BellIcon },
  ]

  return (
    <div className="page-stack">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-campus-teal">
            Dashboard
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-campus-ink sm:text-[2.125rem]">
            Welcome back{firstName ? `, ${firstName}` : ''}
          </h1>
          <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-campus-muted sm:text-[15px]">
            Track your reports, review potential matches, and verify ownership before items
            are released.
          </p>
        </div>
        <div className="hidden sm:block">
          <LinkButton href="/search" variant="secondary" className="gap-2">
            <SearchIcon className="h-4 w-4" />
            Browse all items
          </LinkButton>
        </div>
      </header>

      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      {/* AI assistant — the highlight of CampusFind */}
      <AssistantHero firstName={firstName} />

      {/* Stats */}
      <section aria-label="Summary" className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {stats.map(({ label, value, icon: Icon }) => (
          <div
            key={label}
            className="flex items-center gap-3.5 rounded-xl border border-campus-border bg-campus-surface p-4 shadow-sm"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-campus-sky text-campus-teal">
              <Icon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-2xl font-semibold leading-none tabular-nums text-campus-ink">
                {loading ? '–' : value}
              </p>
              <p className="mt-1 truncate text-xs font-medium text-campus-muted">{label}</p>
            </div>
          </div>
        ))}
      </section>

      {/* Main two-column area */}
      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-xl border border-campus-border bg-campus-surface shadow-sm lg:col-span-2">
          <SectionHeading title="Your recent reports" href="/search" linkLabel="View all" />
          {!loading && myItems.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="No reports yet"
                description="When you report a lost or found item it will show up here."
                action={<LinkButton href="/items/lost/new">Report a lost item</LinkButton>}
              />
            </div>
          ) : (
            <ul className="divide-y divide-campus-border/70">
              {myItems.slice(0, 5).map((item) => (
                <ReportRow key={item.id} item={item} />
              ))}
            </ul>
          )}
        </section>

        <div className="flex flex-col gap-6">
          <section className="rounded-xl border border-campus-border bg-campus-surface shadow-sm">
            <SectionHeading title="Quick actions" />
            <div className="flex flex-col gap-1 p-2">
              <QuickAction
                href="/items/lost/new"
                icon={PlusIcon}
                title="Report a lost item"
                description="Describe what you lost and where"
                accent
              />
              <QuickAction
                href="/items/found/new"
                icon={PackageIcon}
                title="Report a found item"
                description="Help return something to its owner"
              />
              <QuickAction
                href="/search"
                icon={SearchIcon}
                title="Search listings"
                description="Browse lost and found items on campus"
              />
            </div>
          </section>

          <section className="rounded-xl border border-campus-border bg-campus-surface shadow-sm">
            <SectionHeading
              title="Notifications"
              href="/notifications"
              linkLabel="View all"
              count={notices.length}
            />
            {notices.length === 0 ? (
              <p className="px-5 py-6 text-center text-sm text-campus-muted">
                You&apos;re all caught up.
              </p>
            ) : (
              <ul className="divide-y divide-campus-border/70">
                {notices.slice(0, 4).map((n) => (
                  <li key={n.id} className="flex gap-3 px-5 py-3.5">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-campus-teal" aria-hidden />
                    <div className="min-w-0">
                      <p className="text-sm leading-snug text-campus-ink">{n.message}</p>
                      <p className="mt-1 text-xs text-campus-muted">{formatDate(n.createdAt)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      {/* Campus listings */}
      <section>
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-campus-ink">Latest campus listings</h2>
            <p className="mt-0.5 text-sm text-campus-muted">
              Recently reported lost and found items across campus.
            </p>
          </div>
          <Link
            href="/search"
            className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-campus-teal hover:text-campus-teal-dark"
          >
            See all <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>
        {!loading && recent.length === 0 ? (
          <EmptyState
            title="No listings yet"
            description="Campus reports will appear here as they are submitted."
          />
        ) : (
          <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-2 sm:mx-0 sm:grid sm:snap-none sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4">
            {recent.map((item) => (
              <div key={item.id} className="w-[78%] max-w-xs shrink-0 snap-start sm:w-auto sm:max-w-none">
                <ItemCard item={item} />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

const SectionHeading = ({
  title,
  href,
  linkLabel,
  count,
}: {
  title: string
  href?: string
  linkLabel?: string
  count?: number
}) => (
  <div className="flex items-center justify-between gap-2 border-b border-campus-border/70 px-5 py-3.5">
    <h2 className="flex items-center gap-2 text-[15px] font-semibold text-campus-ink">
      {title}
      {count ? (
        <span className="rounded-full bg-campus-teal px-2 py-0.5 text-[11px] font-semibold leading-none text-white">
          {count}
        </span>
      ) : null}
    </h2>
    {href ? (
      <Link
        href={href}
        className="text-sm font-medium text-campus-teal hover:text-campus-teal-dark"
      >
        {linkLabel}
      </Link>
    ) : null}
  </div>
)

const ReportRow = ({ item }: { item: LostFoundItem }) => {
  const isLost = item.type === 'lost'
  return (
    <li>
      <Link
        href={`/items/${item.id}`}
        className="group flex items-center gap-3 px-4 py-3.5 transition hover:bg-campus-mist/60 active:bg-campus-mist/60 sm:gap-4 sm:px-5"
      >
        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-campus-mist">
          {item.photoUrl ? (
            <Image src={item.photoUrl} alt="" fill className="object-cover" unoptimized />
          ) : (
            <div className="flex h-full items-center justify-center text-campus-muted/60">
              <ImageIcon className="h-5 w-5" />
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate font-medium text-campus-ink group-hover:text-campus-teal">
              {item.title}
            </p>
            <span
              className={cn(
                'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider',
                isLost ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'
              )}
            >
              {isLost ? 'Lost' : 'Found'}
            </span>
          </div>
          <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-campus-muted">
            <MapPinIcon className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{item.location}</span>
            <span aria-hidden className="px-1">
              ·
            </span>
            <span className="truncate">{formatDate(item.dateEvent)}</span>
          </p>
        </div>
        {item.status !== item.type ? (
          <Badge tone="neutral">{STATUS_LABELS[item.status] ?? item.status}</Badge>
        ) : null}
        <ArrowRightIcon className="hidden h-4 w-4 shrink-0 text-campus-muted/60 transition group-hover:translate-x-0.5 group-hover:text-campus-teal sm:block" />
      </Link>
    </li>
  )
}

const QuickAction = ({
  href,
  icon: Icon,
  title,
  description,
  accent,
}: {
  href: string
  icon: (p: React.SVGProps<SVGSVGElement>) => React.ReactElement
  title: string
  description: string
  accent?: boolean
}) => (
  <Link
    href={href}
    className="group flex items-center gap-3 rounded-lg px-3 py-2.5 transition hover:bg-campus-mist"
  >
    <span
      className={cn(
        'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
        accent ? 'bg-campus-teal text-white' : 'bg-campus-sky text-campus-teal'
      )}
    >
      <Icon className="h-[18px] w-[18px]" />
    </span>
    <span className="min-w-0 flex-1">
      <span className="block text-sm font-medium text-campus-ink">{title}</span>
      <span className="block truncate text-xs text-campus-muted">{description}</span>
    </span>
    <ArrowRightIcon className="h-4 w-4 shrink-0 text-campus-muted/50 transition group-hover:translate-x-0.5 group-hover:text-campus-teal" />
  </Link>
)
