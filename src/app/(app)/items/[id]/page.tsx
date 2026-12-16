'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useEffect, useState, type ReactNode } from 'react'
import { useAuth } from '@/contexts/auth-context'
import { getItemById, getItemPrivateDetails, updateItemStatus } from '@/lib/services/items'
import { listMatchesForItem } from '@/lib/services/matches'
import { createClaim } from '@/lib/services/claims'
import { createNotification } from '@/lib/services/notifications'
import { claimSchema } from '@/lib/schemas'
import { STATUS_LABELS, cn, formatDate } from '@/lib/utils'
import type { ItemMatch, LostFoundItem } from '@/types'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Button, LinkButton } from '@/components/ui/button'
import { Surface } from '@/components/ui/surface'
import { EmptyState } from '@/components/ui/empty-state'
import {
  ArchiveIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  CalendarIcon,
  ClockIcon,
  ImageIcon,
  LockIcon,
  MapPinIcon,
  PaletteIcon,
  SparklesIcon,
  TagIcon,
  UserIcon,
} from '@/components/ui/icons'

type MatchWithItem = ItemMatch & { other: LostFoundItem | null }

const statusTone = (status: string) => {
  if (status === 'returned') return 'green' as const
  if (status === 'claim_pending' || status === 'under_verification') return 'amber' as const
  if (status === 'archived' || status === 'unclaimed') return 'neutral' as const
  return 'teal' as const
}

const DetailTile = ({
  icon,
  label,
  children,
}: {
  icon: ReactNode
  label: string
  children: ReactNode
}) => (
  <div className="flex items-start gap-3 rounded-lg bg-campus-mist/60 p-3">
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-campus-surface text-campus-teal shadow-sm ring-1 ring-campus-border/70">
      {icon}
    </span>
    <div className="min-w-0">
      <dt className="text-xs font-medium uppercase tracking-wide text-campus-muted">{label}</dt>
      <dd className="mt-0.5 break-words text-sm font-semibold text-campus-ink">{children}</dd>
    </div>
  </div>
)

const scoreTone = (pct: number) =>
  pct >= 80 ? 'bg-emerald-500' : pct >= 50 ? 'bg-amber-500' : 'bg-campus-muted'

export default function ItemDetailPage() {
  const params = useParams<{ id: string }>()
  const { profile } = useAuth()
  const [item, setItem] = useState<LostFoundItem | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [matches, setMatches] = useState<MatchWithItem[]>([])
  const [error, setError] = useState('')
  const [claimMessage, setClaimMessage] = useState('')
  const [claimOk, setClaimOk] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const load = async () => {
      try {
        const found = await getItemById(params.id)
        if (found && (profile?.role === 'admin' || profile?.uid === found.reporterId)) {
          const privateMarks = await getItemPrivateDetails(found.id).catch(() => '')
          if (privateMarks) found.identifyingMarks = privateMarks
        }
        setItem(found)
        if (found) {
          const m = await listMatchesForItem(found.id)
          const withItems = await Promise.all(
            m.map(async (match) => {
              const otherId =
                match.lostItemId === found.id ? match.foundItemId : match.lostItemId
              const other = await getItemById(otherId).catch(() => null)
              return { ...match, other }
            })
          )
          // A pair can be saved once by the rule scorer and once by the AI: show it once,
          // keeping the higher-scoring entry.
          const byPair = new Map<string, MatchWithItem>()
          for (const match of withItems) {
            const key = `${match.lostItemId}:${match.foundItemId}`
            const kept = byPair.get(key)
            if (!kept || match.score > kept.score) byPair.set(key, match)
          }
          setMatches([...byPair.values()].sort((a, b) => b.score - a.score))
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load item')
      } finally {
        setLoaded(true)
      }
    }
    void load()
  }, [params.id, profile?.role, profile?.uid])

  const canSeePrivate = profile?.role === 'admin' || profile?.uid === item?.reporterId

  const handleClaim = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!profile || !item) return
    setSubmitting(true)
    setClaimMessage('')
    try {
      const form = new FormData(event.currentTarget)
      const parsed = claimSchema.parse({
        itemId: item.id,
        verificationAnswers: String(form.get('verificationAnswers') ?? ''),
      })
      const claimId = await createClaim({
        itemId: parsed.itemId,
        claimantId: profile.uid,
        claimantName: profile.name,
        verificationAnswers: parsed.verificationAnswers,
      })
      await createNotification({
        userId: item.reporterId,
        type: 'claim',
        message: `${profile.name} submitted a claim for "${item.title}".`,
        relatedId: claimId,
      })
      // Rules only allow this while the item is still open (found / matching).
      await updateItemStatus(item.id, 'under_verification').catch(() => undefined)
      setClaimOk(true)
      setClaimMessage('Claim submitted. An administrator will review ownership.')
      setItem({ ...item, status: 'under_verification' })
    } catch (err) {
      setClaimOk(false)
      setClaimMessage(err instanceof Error ? err.message : 'Claim failed')
    } finally {
      setSubmitting(false)
    }
  }

  const backLink = (
    <Link
      href="/search"
      className="inline-flex items-center gap-1.5 text-sm font-medium text-campus-muted transition hover:text-campus-teal"
    >
      <ArrowLeftIcon className="h-4 w-4" />
      Back to listings
    </Link>
  )

  if (error || (loaded && !item)) {
    return (
      <div className="page-stack">
        {backLink}
        <EmptyState
          title={error ? "Couldn't load this item" : 'Item not found'}
          description={error || 'It may have been removed or archived.'}
          action={<LinkButton href="/search" variant="secondary">Browse listings</LinkButton>}
        />
      </div>
    )
  }

  if (!item) {
    return (
      <div className="page-stack animate-pulse">
        <div className="h-4 w-32 rounded bg-campus-mist" />
        <div className="space-y-3">
          <div className="h-5 w-24 rounded-full bg-campus-mist" />
          <div className="h-9 w-72 rounded bg-campus-mist" />
        </div>
        <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          <div className="aspect-[16/9] rounded-2xl bg-campus-mist" />
          <div className="h-64 rounded-xl bg-campus-mist" />
        </div>
      </div>
    )
  }

  const isLost = item.type === 'lost'
  const showStatus = item.status !== item.type
  const isReporter = profile?.uid === item.reporterId
  const canClaim = profile && !isReporter && item.type === 'found'

  return (
    <div className="page-stack">
      {backLink}

      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                'rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wider ring-1',
                isLost
                  ? 'bg-rose-50 text-rose-700 ring-rose-200'
                  : 'bg-emerald-50 text-emerald-700 ring-emerald-200'
              )}
            >
              {isLost ? 'Lost item' : 'Found item'}
            </span>
            {showStatus ? (
              <Badge tone={statusTone(item.status)}>
                {STATUS_LABELS[item.status] ?? item.status}
              </Badge>
            ) : null}
            {isReporter ? <Badge>Your report</Badge> : null}
          </div>
          <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-campus-ink sm:text-4xl">
            {item.title}
          </h1>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-campus-muted">
            <ClockIcon className="h-4 w-4" />
            Posted {formatDate(item.createdAt)} by {item.reporterName}
          </p>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        {/* Main column */}
        <section className="space-y-6">
          <div className="relative aspect-[16/9] overflow-hidden rounded-2xl border border-campus-border bg-gradient-to-br from-campus-mist to-campus-sky/70 shadow-sm">
            {item.photoUrl ? (
              <Image src={item.photoUrl} alt={item.title} fill className="object-cover" unoptimized />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-campus-muted/80">
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-campus-surface/80 shadow-sm">
                  <ImageIcon className="h-7 w-7" />
                </span>
                <span className="text-sm font-medium">No photo uploaded</span>
              </div>
            )}
          </div>

          <Surface as="section" className="space-y-5">
            <div>
              <h2 className="text-lg font-semibold text-campus-ink">Description</h2>
              <p className="mt-1.5 whitespace-pre-line leading-relaxed text-campus-muted">
                {item.description || 'No description provided.'}
              </p>
            </div>

            <dl className="grid gap-3 sm:grid-cols-2">
              <DetailTile icon={<TagIcon className="h-4 w-4" />} label="Category">
                <span className="capitalize">{item.category}</span>
              </DetailTile>
              <DetailTile icon={<PaletteIcon className="h-4 w-4" />} label="Color">
                <span className="flex items-center gap-2">
                  <span
                    aria-hidden
                    className="h-3.5 w-3.5 rounded-full ring-1 ring-black/10"
                    style={{ backgroundColor: item.color.toLowerCase() }}
                  />
                  <span className="capitalize">{item.color || '—'}</span>
                </span>
              </DetailTile>
              <DetailTile
                icon={<MapPinIcon className="h-4 w-4" />}
                label={isLost ? 'Last seen at' : 'Found at'}
              >
                {item.location}
              </DetailTile>
              <DetailTile
                icon={<CalendarIcon className="h-4 w-4" />}
                label={isLost ? 'Date lost' : 'Date found'}
              >
                {formatDate(item.dateEvent)}
              </DetailTile>
              <DetailTile icon={<UserIcon className="h-4 w-4" />} label="Reported by">
                {item.reporterName}
              </DetailTile>
              {item.storageLocation ? (
                <DetailTile icon={<ArchiveIcon className="h-4 w-4" />} label="Stored at">
                  {item.storageLocation}
                </DetailTile>
              ) : null}
            </dl>
          </Surface>

          {canSeePrivate && item.identifyingMarks ? (
            <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100">
                <LockIcon className="h-4 w-4" />
              </span>
              <div className="min-w-0 text-sm">
                <p className="font-semibold">Private identifying details</p>
                <p className="mt-0.5 text-xs text-amber-800/80">
                  Only you and administrators can see this. Use it to verify claims.
                </p>
                <p className="mt-2 whitespace-pre-line">{item.identifyingMarks}</p>
              </div>
            </div>
          ) : null}
        </section>

        {/* Sidebar */}
        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          {canClaim ? (
            <Surface as="form" onSubmit={(e) => void handleClaim(e)} className="space-y-3">
              <h2 className="text-lg font-semibold text-campus-ink">Is this yours?</h2>
              <p className="text-sm text-campus-muted">
                Describe details that aren&apos;t shown publicly so staff can verify you own it.
              </p>
              <Textarea
                name="verificationAnswers"
                label="Ownership details"
                required
                placeholder="Unique marks, contents, serial numbers, when/where you lost it…"
              />
              {claimMessage ? (
                <p className={cn('text-sm', claimOk ? 'text-campus-teal' : 'text-red-600')}>
                  {claimMessage}
                </p>
              ) : null}
              <Button type="submit" disabled={submitting || claimOk} className="w-full">
                {submitting ? 'Submitting…' : claimOk ? 'Claim submitted' : 'Submit claim'}
              </Button>
            </Surface>
          ) : null}

          {profile && !isReporter && isLost ? (
            <Surface className="space-y-3">
              <h2 className="text-lg font-semibold text-campus-ink">Seen this item?</h2>
              <p className="text-sm text-campus-muted">
                If you found it, file a found report and we&apos;ll match it automatically.
              </p>
              <LinkButton href="/items/found/new" variant="secondary" className="w-full">
                Report found item
              </LinkButton>
            </Surface>
          ) : null}

          <Surface as="section">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-campus-ink">
                <SparklesIcon className="h-5 w-5 text-campus-teal" />
                Potential matches
              </h2>
              {matches.length ? <Badge tone="teal">{matches.length}</Badge> : null}
            </div>

            {matches.length === 0 ? (
              <p className="mt-3 rounded-lg bg-campus-mist/60 p-4 text-center text-sm text-campus-muted">
                No matches yet. We&apos;ll notify the reporter when one turns up.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {matches.map((match) => {
                  const pct = Math.round(match.score * 100)
                  const otherId =
                    match.lostItemId === item.id ? match.foundItemId : match.lostItemId
                  const reasons = match.rationale
                    .split(';')
                    .map((r) => r.trim())
                    .filter(Boolean)
                  return (
                    <li key={match.id}>
                      <Link
                        href={`/items/${otherId}`}
                        className="group block rounded-xl border border-campus-border p-3 transition hover:border-campus-teal/50 hover:bg-campus-mist/40"
                      >
                        <div className="flex items-center gap-3">
                          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-campus-mist">
                            {match.other?.photoUrl ? (
                              <Image
                                src={match.other.photoUrl}
                                alt=""
                                fill
                                className="object-cover"
                                unoptimized
                              />
                            ) : (
                              <ImageIcon className="absolute inset-0 m-auto h-5 w-5 text-campus-muted/70" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-campus-ink group-hover:text-campus-teal">
                              {match.other?.title ?? 'Paired item'}
                            </p>
                            <p className="truncate text-xs text-campus-muted">
                              {match.other
                                ? `${match.other.type === 'lost' ? 'Lost' : 'Found'} · ${match.other.location}`
                                : match.source === 'ai'
                                  ? 'AI match'
                                  : 'Rule-based match'}
                            </p>
                          </div>
                          <ArrowRightIcon className="h-4 w-4 shrink-0 text-campus-muted transition group-hover:translate-x-0.5 group-hover:text-campus-teal" />
                        </div>

                        <div className="mt-3 flex items-center gap-2">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-campus-mist">
                            <div
                              className={cn('h-full rounded-full', scoreTone(pct))}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-xs font-semibold text-campus-ink">{pct}%</span>
                          <Badge tone={match.source === 'ai' ? 'amber' : 'neutral'}>
                            {match.source === 'ai' ? 'AI' : 'Rule'}
                          </Badge>
                        </div>

                        {reasons.length ? (
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {reasons.map((r) => (
                              <span
                                key={r}
                                className="rounded-md bg-campus-sky px-2 py-0.5 text-[11px] font-medium text-campus-teal-dark first-letter:uppercase"
                              >
                                {r}
                              </span>
                            ))}
                          </div>
                        ) : null}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )}
          </Surface>
        </aside>
      </div>
    </div>
  )
}
