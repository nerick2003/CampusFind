'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { listItems, updateItemStatus } from '@/lib/services/items'
import { listAllClaims, updateClaimDecision } from '@/lib/services/claims'
import { listAllMatches } from '@/lib/services/matches'
import { createNotification } from '@/lib/services/notifications'
import { claimDecisionSchema } from '@/lib/schemas'
import { STATUS_LABELS, formatDate } from '@/lib/utils'
import type { Claim, ItemMatch, LostFoundItem } from '@/types'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { PageHeader } from '@/components/ui/page-header'
import { Surface } from '@/components/ui/surface'
import { EmptyState } from '@/components/ui/empty-state'

export default function AdminPage() {
  const [items, setItems] = useState<LostFoundItem[]>([])
  const [claims, setClaims] = useState<Claim[]>([])
  const [matches, setMatches] = useState<ItemMatch[]>([])
  const [error, setError] = useState('')
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [busyId, setBusyId] = useState<string | null>(null)

  const load = async () => {
    try {
      const [allItems, allClaims, allMatches] = await Promise.all([
        listItems(),
        listAllClaims(),
        listAllMatches(),
      ])
      setItems(allItems)
      setClaims(allClaims)
      setMatches(allMatches)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admin data')
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const stats = useMemo(() => {
    const byStatus = (status: string) => items.filter((i) => i.status === status).length
    return {
      lost: items.filter((i) => i.type === 'lost').length,
      found: items.filter((i) => i.type === 'found').length,
      pendingClaims: claims.filter((c) => c.status === 'pending').length,
      returned: byStatus('returned'),
      matching: byStatus('matching') + matches.length,
      underVerification: byStatus('under_verification'),
    }
  }, [claims, items, matches.length])

  const handleDecision = async (
    claim: Claim,
    decision: 'approved' | 'rejected'
  ) => {
    setBusyId(claim.id)
    setError('')
    try {
      const parsed = claimDecisionSchema.parse({
        claimId: claim.id,
        decision,
        adminNotes: notes[claim.id] ?? '',
      })
      await updateClaimDecision(parsed.claimId, parsed.decision, parsed.adminNotes)
      await updateItemStatus(
        claim.itemId,
        parsed.decision === 'approved' ? 'returned' : 'found'
      )
      await createNotification({
        userId: claim.claimantId,
        type: 'claim_decision',
        message:
          parsed.decision === 'approved'
            ? 'Your claim was approved. Collect the item from campus lost-and-found.'
            : 'Your claim was rejected. Contact lost-and-found staff if you have more proof.',
        relatedId: claim.id,
      })
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Decision failed')
    } finally {
      setBusyId(null)
    }
  }

  const pending = claims.filter((c) => c.status === 'pending')

  const statItems = [
    ['Lost reports', stats.lost],
    ['Found reports', stats.found],
    ['Pending claims', stats.pendingClaims],
    ['Under verification', stats.underVerification],
    ['Returned', stats.returned],
    ['Match records', matches.length],
  ] as const

  return (
    <div className="page-stack">
      <PageHeader
        title="Administrator dashboard"
        description="Manage reports, potential matches, verification requests, and releases."
      />

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <Surface className="overflow-hidden p-0 sm:p-0">
        <div className="grid grid-cols-2 divide-x divide-y divide-campus-border sm:grid-cols-3 lg:grid-cols-6 lg:divide-y-0">
          {statItems.map(([label, value]) => (
            <div key={label} className="px-4 py-4 sm:px-5">
              <p className="text-xs font-medium uppercase tracking-wide text-campus-muted">
                {label}
              </p>
              <p className="mt-1 font-display text-2xl font-semibold text-campus-ink">
                {value}
              </p>
            </div>
          ))}
        </div>
      </Surface>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-campus-ink">Verification queue</h2>
        {pending.length === 0 ? (
          <EmptyState
            title="No pending claims"
            description="New ownership verification requests will appear here."
          />
        ) : (
          <div className="space-y-3">
            {pending.map((claim) => (
              <Surface key={claim.id} as="article" className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-campus-ink">{claim.claimantName}</p>
                    <Link
                      href={`/items/${claim.itemId}`}
                      className="text-sm font-medium text-campus-teal hover:underline"
                    >
                      View item
                    </Link>
                  </div>
                  <Badge tone="amber">{STATUS_LABELS[claim.status]}</Badge>
                </div>
                <p className="text-sm text-campus-muted">{claim.verificationAnswers}</p>
                <Textarea
                  label="Admin notes"
                  name={`notes-${claim.id}`}
                  value={notes[claim.id] ?? ''}
                  onChange={(e) =>
                    setNotes((prev) => ({ ...prev, [claim.id]: e.target.value }))
                  }
                />
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button
                    type="button"
                    className="w-full sm:w-auto"
                    disabled={busyId === claim.id}
                    onClick={() => void handleDecision(claim, 'approved')}
                  >
                    Approve & release
                  </Button>
                  <Button
                    type="button"
                    variant="danger"
                    className="w-full sm:w-auto"
                    disabled={busyId === claim.id}
                    onClick={() => void handleDecision(claim, 'rejected')}
                  >
                    Reject
                  </Button>
                </div>
              </Surface>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-campus-ink">Recent matches</h2>
        <Surface className="overflow-x-auto p-0 sm:p-0">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-campus-border bg-campus-mist/80">
              <tr>
                <th className="px-4 py-3 font-semibold text-campus-ink">Source</th>
                <th className="px-4 py-3 font-semibold text-campus-ink">Score</th>
                <th className="px-4 py-3 font-semibold text-campus-ink">Rationale</th>
                <th className="px-4 py-3 font-semibold text-campus-ink">Links</th>
              </tr>
            </thead>
            <tbody>
              {matches.slice(0, 20).map((match) => (
                <tr
                  key={match.id}
                  className="border-b border-campus-border last:border-0 hover:bg-campus-mist/40"
                >
                  <td className="px-4 py-3 capitalize">{match.source}</td>
                  <td className="px-4 py-3 font-medium">
                    {Math.round(match.score * 100)}%
                  </td>
                  <td className="px-4 py-3 text-campus-muted">{match.rationale}</td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/items/${match.lostItemId}`}
                      className="font-medium text-campus-teal hover:underline"
                    >
                      Lost
                    </Link>
                    {' / '}
                    <Link
                      href={`/items/${match.foundItemId}`}
                      className="font-medium text-campus-teal hover:underline"
                    >
                      Found
                    </Link>
                  </td>
                </tr>
              ))}
              {matches.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-campus-muted">
                    No match records yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </Surface>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-campus-ink">Recent reports</h2>
        <Surface className="overflow-hidden p-0 sm:p-0">
          <ul className="divide-y divide-campus-border">
            {items.slice(0, 12).map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm sm:px-5"
              >
                <Link
                  href={`/items/${item.id}`}
                  className="font-medium text-campus-teal hover:underline"
                >
                  {item.title}
                </Link>
                <span className="text-campus-muted">
                  {item.type} · {STATUS_LABELS[item.status]} · {formatDate(item.createdAt)}
                </span>
              </li>
            ))}
            {items.length === 0 ? (
              <li className="px-4 py-8 text-center text-sm text-campus-muted">
                No reports yet.
              </li>
            ) : null}
          </ul>
        </Surface>
      </section>
    </div>
  )
}
