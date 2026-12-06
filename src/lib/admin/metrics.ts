import {
  differenceInCalendarDays,
  eachDayOfInterval,
  eachMonthOfInterval,
  eachWeekOfInterval,
  endOfDay,
  format,
  isWithinInterval,
  startOfDay,
  startOfMonth,
  startOfWeek,
  subDays,
} from 'date-fns'
import type { Claim, ItemMatch, LostFoundItem } from '@/types'
import { ITEM_CATEGORIES, STATUS_LABELS } from '@/lib/utils'

export type RangeKey = '7d' | '30d' | '90d' | 'all'

export const RANGE_OPTIONS: { key: RangeKey; label: string; days: number | null }[] = [
  { key: '7d', label: '7 days', days: 7 },
  { key: '30d', label: '30 days', days: 30 },
  { key: '90d', label: '90 days', days: 90 },
  { key: 'all', label: 'All time', days: null },
]

type Interval = { start: Date; end: Date }

export type TrendBucket = {
  label: string
  full: string
  values: number[]
}

export type Kpi = {
  label: string
  value: string
  hint: string
  delta?: string
}

const inRange = (iso: string, interval: Interval) => {
  const d = new Date(iso)
  return !Number.isNaN(d.getTime()) && isWithinInterval(d, interval)
}

const median = (values: number[]) => {
  if (values.length === 0) return null
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

const pct = (n: number, d: number) => (d === 0 ? null : Math.round((n / d) * 100))

const titleCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

const resolveInterval = (range: RangeKey, items: LostFoundItem[], now: Date): Interval => {
  const days = RANGE_OPTIONS.find((r) => r.key === range)?.days
  if (days) return { start: startOfDay(subDays(now, days - 1)), end: endOfDay(now) }
  const earliest = items.reduce<Date>((min, i) => {
    const d = new Date(i.createdAt)
    return d < min ? d : min
  }, subDays(now, 29))
  return { start: startOfDay(earliest), end: endOfDay(now) }
}

const previousInterval = (interval: Interval): Interval => {
  const span = differenceInCalendarDays(interval.end, interval.start) + 1
  return {
    start: startOfDay(subDays(interval.start, span)),
    end: endOfDay(subDays(interval.start, 1)),
  }
}

const buildTrend = (items: LostFoundItem[], interval: Interval): TrendBucket[] => {
  const span = differenceInCalendarDays(interval.end, interval.start) + 1
  let starts: Date[]
  let keyOf: (d: Date) => number
  let label: (d: Date) => string
  let full: (d: Date) => string

  if (span <= 45) {
    starts = eachDayOfInterval(interval)
    keyOf = (d) => startOfDay(d).getTime()
    label = (d) => format(d, 'MMM d')
    full = (d) => format(d, 'EEE, MMM d')
  } else if (span <= 200) {
    starts = eachWeekOfInterval(interval)
    keyOf = (d) => startOfWeek(d).getTime()
    label = (d) => format(d, 'MMM d')
    full = (d) => `Week of ${format(d, 'MMM d')}`
  } else {
    starts = eachMonthOfInterval(interval)
    keyOf = (d) => startOfMonth(d).getTime()
    label = (d) => format(d, 'MMM yy')
    full = (d) => format(d, 'MMMM yyyy')
  }

  const index = new Map(starts.map((d, i) => [keyOf(d), i]))
  const buckets: TrendBucket[] = starts.map((d) => ({
    label: label(d),
    full: full(d),
    values: [0, 0],
  }))
  for (const item of items) {
    const i = index.get(keyOf(new Date(item.createdAt)))
    if (i === undefined) continue
    buckets[i].values[item.type === 'lost' ? 0 : 1] += 1
  }
  return buckets
}

export const computeAdminMetrics = (
  range: RangeKey,
  allItems: LostFoundItem[],
  allClaims: Claim[],
  allMatches: ItemMatch[],
  now = new Date()
) => {
  const interval = resolveInterval(range, allItems, now)
  const prev = range === 'all' ? null : previousInterval(interval)

  const items = allItems.filter((i) => inRange(i.createdAt, interval))
  const claims = allClaims.filter((c) => inRange(c.createdAt, interval))
  const matches = allMatches.filter((m) => inRange(m.createdAt, interval))
  const prevItems = prev ? allItems.filter((i) => inRange(i.createdAt, prev)) : []

  const returned = items.filter((i) => i.status === 'returned')
  const returnRate = pct(returned.length, items.length)
  const prevReturnRate = pct(
    prevItems.filter((i) => i.status === 'returned').length,
    prevItems.length
  )

  const daysToReturn = median(
    returned.map(
      (i) => (new Date(i.updatedAt).getTime() - new Date(i.createdAt).getTime()) / 86_400_000
    )
  )

  const decided = claims.filter((c) => c.status !== 'pending')
  const approvalRate = pct(
    decided.filter((c) => c.status === 'approved').length,
    decided.length
  )
  const avgScore =
    matches.length === 0
      ? null
      : Math.round((matches.reduce((s, m) => s + m.score, 0) / matches.length) * 100)

  const prevLabel = range === 'all' ? '' : `vs previous ${RANGE_OPTIONS.find((r) => r.key === range)?.label}`
  const countDelta = (now: number, before: number) => {
    const diff = now - before
    return `${diff > 0 ? '▲' : diff < 0 ? '▼' : '–'} ${Math.abs(diff)} ${prevLabel}`
  }

  const kpis: Kpi[] = [
    {
      label: 'Reports filed',
      value: String(items.length),
      hint: `${items.filter((i) => i.type === 'lost').length} lost · ${items.filter((i) => i.type === 'found').length} found`,
      delta: prev ? countDelta(items.length, prevItems.length) : undefined,
    },
    {
      label: 'Return rate',
      value: returnRate === null ? '—' : `${returnRate}%`,
      hint: `${returned.length} of ${items.length} items returned`,
      delta:
        prev && returnRate !== null && prevReturnRate !== null
          ? `${returnRate - prevReturnRate >= 0 ? '▲' : '▼'} ${Math.abs(returnRate - prevReturnRate)} pts ${prevLabel}`
          : undefined,
    },
    {
      label: 'Median time to return',
      value: daysToReturn === null ? '—' : daysToReturn < 1 ? '<1 day' : `${daysToReturn.toFixed(1)} days`,
      hint: 'From report to release',
    },
    {
      label: 'Pending claims',
      value: String(allClaims.filter((c) => c.status === 'pending').length),
      hint: 'Awaiting verification now',
    },
    {
      label: 'Claim approval rate',
      value: approvalRate === null ? '—' : `${approvalRate}%`,
      hint: `${decided.length} claims decided`,
    },
    {
      label: 'Avg. match score',
      value: avgScore === null ? '—' : `${avgScore}%`,
      hint: `${matches.length} match ${matches.length === 1 ? 'record' : 'records'}`,
    },
  ]

  const categories = ITEM_CATEGORIES.map((cat) => {
    const inCat = items.filter((i) => i.category === cat)
    return {
      label: titleCase(cat),
      values: [
        inCat.filter((i) => i.type === 'lost').length,
        inCat.filter((i) => i.type === 'found').length,
      ],
    }
  })
    .filter((r) => r.values[0] + r.values[1] > 0)
    .sort((a, b) => b.values[0] + b.values[1] - (a.values[0] + a.values[1]))

  const statusOrder = [
    'lost',
    'found',
    'matching',
    'claim_pending',
    'under_verification',
    'returned',
    'unclaimed',
    'archived',
  ]
  const pipeline = statusOrder
    .map((s) => ({
      label: STATUS_LABELS[s] ?? s,
      values: [items.filter((i) => i.status === s).length],
    }))
    .filter((r) => r.values[0] > 0)

  const locationCounts = new Map<string, number>()
  for (const item of items) {
    const key = item.location.trim() || 'Unspecified'
    locationCounts.set(key, (locationCounts.get(key) ?? 0) + 1)
  }
  const locations = [...locationCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([label, count]) => ({ label, values: [count] }))

  const claimOutcomes = {
    pending: claims.filter((c) => c.status === 'pending').length,
    approved: claims.filter((c) => c.status === 'approved').length,
    rejected: claims.filter((c) => c.status === 'rejected').length,
  }

  const scoreBins = [
    { label: '<50%', min: 0, max: 0.5 },
    { label: '50–69%', min: 0.5, max: 0.7 },
    { label: '70–84%', min: 0.7, max: 0.85 },
    { label: '85–100%', min: 0.85, max: 1.01 },
  ].map((b) => ({
    label: b.label,
    value: matches.filter((m) => m.score >= b.min && m.score < b.max).length,
  }))

  return {
    kpis,
    trend: buildTrend(items, interval),
    categories,
    pipeline,
    locations,
    claimOutcomes,
    scoreBins,
    matchSources: {
      rule: matches.filter((m) => m.source === 'rule').length,
      ai: matches.filter((m) => m.source === 'ai').length,
    },
  }
}
