'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/auth-context'
import { getItemById, updateItemStatus } from '@/lib/services/items'
import { listMatchesForItem } from '@/lib/services/matches'
import { createClaim } from '@/lib/services/claims'
import { createNotification } from '@/lib/services/notifications'
import { claimSchema } from '@/lib/schemas'
import { STATUS_LABELS, formatDate } from '@/lib/utils'
import type { ItemMatch, LostFoundItem } from '@/types'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/ui/page-header'
import { Surface } from '@/components/ui/surface'

export default function ItemDetailPage() {
  const params = useParams<{ id: string }>()
  const { profile } = useAuth()
  const [item, setItem] = useState<LostFoundItem | null>(null)
  const [matches, setMatches] = useState<ItemMatch[]>([])
  const [error, setError] = useState('')
  const [claimMessage, setClaimMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const load = async () => {
      try {
        const found = await getItemById(params.id)
        setItem(found)
        if (found) {
          const m = await listMatchesForItem(found.id)
          setMatches(m)
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load item')
      }
    }
    void load()
  }, [params.id])

  const canSeePrivate =
    profile?.role === 'admin' || profile?.uid === item?.reporterId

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
      await updateItemStatus(item.id, 'under_verification')
      await createNotification({
        userId: item.reporterId,
        type: 'claim',
        message: `${profile.name} submitted a claim for "${item.title}".`,
        relatedId: claimId,
      })
      setClaimMessage('Claim submitted. An administrator will review ownership.')
      setItem({ ...item, status: 'under_verification' })
    } catch (err) {
      setClaimMessage(err instanceof Error ? err.message : 'Claim failed')
    } finally {
      setSubmitting(false)
    }
  }

  if (error) return <p className="text-red-600">{error}</p>
  if (!item) return <p className="text-campus-muted">Loading item...</p>

  return (
    <div className="page-stack">
      <PageHeader
        title={item.title}
        description={item.description}
        actions={
          <>
            <Badge tone="teal">{STATUS_LABELS[item.status]}</Badge>
            <Badge>{item.type}</Badge>
          </>
        }
      />

      <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <section className="space-y-4">
          <div className="relative h-72 overflow-hidden rounded-xl border border-campus-border bg-campus-mist shadow-sm">
            {item.photoUrl ? (
              <Image
                src={item.photoUrl}
                alt={item.title}
                fill
                className="object-cover"
                unoptimized
              />
            ) : (
              <div className="flex h-full items-center justify-center text-campus-muted">
                No photo uploaded
              </div>
            )}
          </div>

          <Surface as="section">
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-campus-muted">Category</dt>
                <dd className="mt-0.5 font-medium capitalize">{item.category}</dd>
              </div>
              <div>
                <dt className="text-campus-muted">Color</dt>
                <dd className="mt-0.5 font-medium">{item.color}</dd>
              </div>
              <div>
                <dt className="text-campus-muted">Location</dt>
                <dd className="mt-0.5 font-medium">{item.location}</dd>
              </div>
              <div>
                <dt className="text-campus-muted">Date</dt>
                <dd className="mt-0.5 font-medium">{formatDate(item.dateEvent)}</dd>
              </div>
              <div>
                <dt className="text-campus-muted">Reported by</dt>
                <dd className="mt-0.5 font-medium">{item.reporterName}</dd>
              </div>
              {item.storageLocation ? (
                <div>
                  <dt className="text-campus-muted">Stored at</dt>
                  <dd className="mt-0.5 font-medium">{item.storageLocation}</dd>
                </div>
              ) : null}
            </dl>
          </Surface>

          {canSeePrivate && item.identifyingMarks ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <p className="font-semibold">Private identifying details</p>
              <p className="mt-1">{item.identifyingMarks}</p>
            </div>
          ) : null}
        </section>

        <aside className="space-y-6">
          <Surface as="section">
            <h2 className="text-lg font-semibold text-campus-ink">Potential matches</h2>
            {matches.length === 0 ? (
              <p className="mt-2 text-sm text-campus-muted">No matches yet.</p>
            ) : (
              <ul className="mt-3 divide-y divide-campus-border">
                {matches.map((match) => {
                  const otherId =
                    match.lostItemId === item.id ? match.foundItemId : match.lostItemId
                  return (
                    <li key={match.id} className="py-3 text-sm first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2">
                        <Badge tone={match.source === 'ai' ? 'amber' : 'teal'}>
                          {match.source}
                        </Badge>
                        <span className="font-semibold">
                          {Math.round(match.score * 100)}%
                        </span>
                      </div>
                      <p className="mt-1 text-campus-muted">{match.rationale}</p>
                      <Link
                        href={`/items/${otherId}`}
                        className="mt-2 inline-block font-medium text-campus-teal hover:underline"
                      >
                        View paired item
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )}
          </Surface>

          {profile && profile.uid !== item.reporterId && item.type === 'found' ? (
            <Surface
              as="form"
              onSubmit={(e) => void handleClaim(e)}
              className="space-y-3"
            >
              <h2 className="text-lg font-semibold text-campus-ink">Claim this item</h2>
              <p className="text-sm text-campus-muted">
                Describe private details that were not shown publicly so staff can verify
                ownership.
              </p>
              <Textarea
                name="verificationAnswers"
                label="Ownership verification answers"
                required
                placeholder="Unique marks, contents, serial numbers, when/where you lost it..."
              />
              {claimMessage ? (
                <p className="text-sm text-campus-teal">{claimMessage}</p>
              ) : null}
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit claim'}
              </Button>
            </Surface>
          ) : null}
        </aside>
      </div>
    </div>
  )
}
