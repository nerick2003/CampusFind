'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { listItems, updateItemStatus } from '@/lib/services/items'
import { listAllClaims, updateClaimDecision } from '@/lib/services/claims'
import { listAllMatches } from '@/lib/services/matches'
import { createNotification } from '@/lib/services/notifications'
import { claimDecisionSchema } from '@/lib/schemas'
import { STATUS_LABELS, cn, formatDate } from '@/lib/utils'
import { RANGE_OPTIONS, computeAdminMetrics, type RangeKey } from '@/lib/admin/metrics'
import {
  BarList,
  ChartCard,
  ColumnChart,
  SegmentedBar,
  TrendChart,
  type Series,
} from '@/components/admin/charts'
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
  const [range, setRange] = useState<RangeKey>('30d')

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

  const metrics = useMemo(
    () => computeAdminMetrics(range, items, claims, matches),
    [range, items, claims, matches]
  )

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

  const lostFound: Series[] = [
    { name: 'Lost', color: 'var(--viz-lost)' },
    { name: 'Found', color: 'var(--viz-found)' },
  ]
  const primary: Series[] = [{ name: 'Items', color: 'var(--viz-primary)' }]
  const rangeLabel = RANGE_OPTIONS.find((r) => r.key === range)?.label

  return (
    <div className="page-stack">
      <PageHeader
        title="Administrator dashboard"
        description="Manage reports, potential matches, verification requests, and releases."
        actions={
          <div
            role="radiogroup"
            aria-label="Time range"
            className="inline-flex rounded-lg border border-campus-border bg-campus-surface p-1"
          >
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                role="radio"
                aria-checked={range === opt.key}
                onClick={() => setRange(opt.key)}
                className={cn(
                  'rounded-md px-3 py-1.5 text-xs font-semibold transition-colors',
                  range === opt.key
                    ? 'bg-campus-teal text-white'
                    : 'text-campus-muted hover:bg-campus-mist hover:text-campus-ink'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        }
      />

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <section
        aria-label="Key metrics"
        className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6"
      >
        {metrics.kpis.map((kpi) => (
          <Surface key={kpi.label} className="flex flex-col gap-1 p-4 sm:p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-campus-muted">
              {kpi.label}
            </p>
            <p className="font-display text-3xl font-semibold text-campus-ink">{kpi.value}</p>
            <p className="text-xs text-campus-muted">{kpi.hint}</p>
            {kpi.delta ? (
              <p className="mt-auto pt-1 text-[11px] font-medium text-campus-muted">
                {kpi.delta}
              </p>
            ) : null}
          </Surface>
        ))}
      </section>

      <ChartCard
        title="Reports over time"
        subtitle={`Lost and found reports filed · ${rangeLabel}`}
        legend={lostFound}
        table={{
          headers: ['Period', 'Lost', 'Found'],
          rows: metrics.trend.map((b) => [b.full, b.values[0], b.values[1]]),
        }}
      >
        <TrendChart buckets={metrics.trend} series={lostFound} />
      </ChartCard>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard
          title="Reports by category"
          subtitle="Which kinds of items go missing most"
          legend={lostFound}
          table={{
            headers: ['Category', 'Lost', 'Found', 'Total'],
            rows: metrics.categories.map((r) => [
              r.label,
              r.values[0],
              r.values[1],
              r.values[0] + r.values[1],
            ]),
          }}
        >
          <BarList rows={metrics.categories} series={lostFound} />
        </ChartCard>

        <ChartCard
          title="Item status pipeline"
          subtitle="Where reports currently sit in the workflow"
          table={{
            headers: ['Status', 'Items'],
            rows: metrics.pipeline.map((r) => [r.label, r.values[0]]),
          }}
        >
          <BarList rows={metrics.pipeline} series={primary} />
        </ChartCard>

        <ChartCard
          title="Top locations"
          subtitle="Campus spots with the most reports"
          table={{
            headers: ['Location', 'Reports'],
            rows: metrics.locations.map((r) => [r.label, r.values[0]]),
          }}
        >
          <BarList rows={metrics.locations} series={primary} />
        </ChartCard>

        <ChartCard
          title="Claims & match quality"
          subtitle="Verification decisions and match confidence"
          table={{
            headers: ['Metric', 'Count'],
            rows: [
              ['Claims approved', metrics.claimOutcomes.approved],
              ['Claims pending', metrics.claimOutcomes.pending],
              ['Claims rejected', metrics.claimOutcomes.rejected],
              ...metrics.scoreBins.map((b) => [`Matches scoring ${b.label}`, b.value]),
            ],
          }}
        >
          <SegmentedBar
            segments={[
              {
                label: 'Approved',
                value: metrics.claimOutcomes.approved,
                color: 'var(--viz-good)',
                icon: <CheckGlyph />,
              },
              {
                label: 'Pending',
                value: metrics.claimOutcomes.pending,
                color: 'var(--viz-warning)',
                icon: <ClockGlyph />,
              },
              {
                label: 'Rejected',
                value: metrics.claimOutcomes.rejected,
                color: 'var(--viz-critical)',
                icon: <CrossGlyph />,
              },
            ]}
          />
          <div className="mt-5 border-t border-campus-border pt-4">
            <div className="mb-2 flex items-baseline justify-between">
              <p className="text-sm font-semibold text-campus-ink">Match confidence</p>
              <p className="text-xs text-campus-muted">
                {metrics.matchSources.rule} rule · {metrics.matchSources.ai} AI
              </p>
            </div>
            <ColumnChart
              bins={metrics.scoreBins}
              color="var(--viz-primary)"
              unit="Matches"
              height={160}
            />
          </div>
        </ChartCard>
      </div>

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
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-campus-mist">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.round(match.score * 100)}%`,
                            background: 'var(--viz-primary)',
                          }}
                        />
                      </div>
                      <span className="font-medium tabular-nums">
                        {Math.round(match.score * 100)}%
                      </span>
                    </div>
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
                <span className="flex items-center gap-2 text-campus-muted">
                  <Badge tone={item.type === 'lost' ? 'amber' : 'teal'}>{item.type}</Badge>
                  <Badge tone={item.status === 'returned' ? 'green' : 'neutral'}>
                    {STATUS_LABELS[item.status]}
                  </Badge>
                  <span className="text-xs">{formatDate(item.createdAt)}</span>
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

const glyphProps = {
  viewBox: '0 0 16 16',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  className: 'h-3.5 w-3.5',
  'aria-hidden': true,
}

const CheckGlyph = () => (
  <svg {...glyphProps}>
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
)

const ClockGlyph = () => (
  <svg {...glyphProps}>
    <circle cx="8" cy="8" r="6" />
    <path d="M8 5v3l2 1.5" />
  </svg>
)

const CrossGlyph = () => (
  <svg {...glyphProps}>
    <path d="m4.5 4.5 7 7m0-7-7 7" />
  </svg>
)
