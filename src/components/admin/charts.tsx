'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

export type Series = { name: string; color: string }

/* ------------------------------------------------------------------ */
/* Shared pieces                                                       */
/* ------------------------------------------------------------------ */

const useWidth = <T extends HTMLElement>() => {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, width] as const
}

const niceScale = (max: number) => {
  const target = Math.max(max, 4)
  const raw = target / 4
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = Math.max(1, [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw)
  const top = Math.ceil(target / step) * step
  const ticks: number[] = []
  for (let t = 0; t <= top; t += step) ticks.push(t)
  return { top, ticks }
}

export const Legend = ({ series }: { series: Series[] }) => (
  <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-campus-muted">
    {series.map((s) => (
      <li key={s.name} className="flex items-center gap-1.5">
        <span
          aria-hidden
          className="inline-block h-2.5 w-2.5 rounded-[3px]"
          style={{ background: s.color }}
        />
        {s.name}
      </li>
    ))}
  </ul>
)

type Tip = { x: number; y: number; content: ReactNode } | null

const Tooltip = ({ tip, containerWidth }: { tip: Tip; containerWidth: number }) => {
  if (!tip) return null
  const flip = tip.x > containerWidth - 180
  return (
    <div
      role="status"
      className="pointer-events-none absolute z-10 min-w-35 rounded-lg border border-campus-border bg-campus-surface px-3 py-2 text-xs shadow-lg"
      style={{
        left: flip ? undefined : tip.x + 14,
        right: flip ? containerWidth - tip.x + 14 : undefined,
        top: Math.max(0, tip.y - 12),
      }}
    >
      {tip.content}
    </div>
  )
}

const TipRow = ({ color, name, value }: { color?: string; name: string; value: ReactNode }) => (
  <div className="flex items-center justify-between gap-4 py-0.5">
    <span className="flex items-center gap-1.5 text-campus-muted">
      {color ? (
        <span className="inline-block h-2 w-2 rounded-full" style={{ background: color }} />
      ) : null}
      {name}
    </span>
    <span className="font-semibold tabular-nums text-campus-ink">{value}</span>
  </div>
)

/** Card wrapper with title, optional legend and a chart/table toggle. */
export const ChartCard = ({
  title,
  subtitle,
  legend,
  table,
  children,
  className,
}: {
  title: string
  subtitle?: string
  legend?: Series[]
  table: { headers: string[]; rows: (string | number)[][] }
  children: ReactNode
  className?: string
}) => {
  const [showTable, setShowTable] = useState(false)
  return (
    <section
      className={cn(
        'flex flex-col rounded-xl border border-campus-border bg-campus-surface p-4 shadow-sm sm:p-5',
        className
      )}
    >
      <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-campus-ink">{title}</h3>
          {subtitle ? <p className="mt-0.5 text-xs text-campus-muted">{subtitle}</p> : null}
        </div>
        <div className="flex items-center gap-3">
          {legend && legend.length > 1 ? <Legend series={legend} /> : null}
          <button
            type="button"
            onClick={() => setShowTable((v) => !v)}
            className="rounded-md px-2 py-1 text-xs font-medium text-campus-muted hover:bg-campus-mist hover:text-campus-ink"
            aria-pressed={showTable}
          >
            {showTable ? 'Chart' : 'Table'}
          </button>
        </div>
      </header>
      <div className="flex-1">
        {showTable ? (
          <div className="max-h-72 overflow-auto">
            <table className="min-w-full text-left text-xs">
              <thead className="sticky top-0 bg-campus-surface">
                <tr className="border-b border-campus-border">
                  {table.headers.map((h, i) => (
                    <th
                      key={h}
                      className={cn('px-2 py-2 font-semibold text-campus-ink', i > 0 && 'text-right')}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((row, r) => (
                  <tr key={r} className="border-b border-campus-border last:border-0">
                    {row.map((cell, i) => (
                      <td
                        key={i}
                        className={cn(
                          'px-2 py-1.5',
                          i > 0 ? 'text-right tabular-nums text-campus-ink' : 'text-campus-muted'
                        )}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          children
        )}
      </div>
    </section>
  )
}

export const ChartEmpty = ({ message = 'No data in this period.' }: { message?: string }) => (
  <div className="flex h-full min-h-40 items-center justify-center rounded-lg border border-dashed border-campus-border text-sm text-campus-muted">
    {message}
  </div>
)

/* ------------------------------------------------------------------ */
/* Line chart (trend over time)                                        */
/* ------------------------------------------------------------------ */

export const TrendChart = ({
  buckets,
  series,
  height = 240,
}: {
  buckets: { label: string; full: string; values: number[] }[]
  series: Series[]
  height?: number
}) => {
  const [ref, width] = useWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)

  const m = { t: 12, r: 44, b: 28, l: 32 }
  const innerW = Math.max(0, width - m.l - m.r)
  const innerH = height - m.t - m.b
  const n = buckets.length
  const max = Math.max(0, ...buckets.flatMap((b) => b.values))
  const { top, ticks } = niceScale(max)

  const x = (i: number) => m.l + (n <= 1 ? innerW / 2 : (i * innerW) / (n - 1))
  const y = (v: number) => m.t + innerH - (v / top) * innerH

  const labelEvery = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(innerW / 72))))

  // End labels: nudge apart if they collide.
  const ends = series.map((s, si) => ({
    si,
    v: buckets[n - 1]?.values[si] ?? 0,
    y: y(buckets[n - 1]?.values[si] ?? 0),
  }))
  ends.sort((a, b) => a.y - b.y)
  for (let i = 1; i < ends.length; i++) {
    if (ends[i].y - ends[i - 1].y < 14) ends[i].y = ends[i - 1].y + 14
  }

  const onMove = (e: React.MouseEvent<SVGRectElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const px = e.clientX - rect.left
    const i = n <= 1 ? 0 : Math.round((px / rect.width) * (n - 1))
    setHover(Math.min(n - 1, Math.max(0, i)))
  }

  const hb = hover !== null ? buckets[hover] : null

  return (
    <div ref={ref} className="relative w-full" style={{ height }}>
      {width > 0 && n > 0 ? (
        <svg width={width} height={height} role="img" aria-label="Reports over time">
          {ticks.map((t) => (
            <g key={t}>
              <line
                x1={m.l}
                x2={m.l + innerW}
                y1={y(t)}
                y2={y(t)}
                stroke={t === 0 ? 'var(--viz-axis)' : 'var(--viz-grid)'}
                strokeWidth={1}
              />
              <text
                x={m.l - 8}
                y={y(t)}
                dy="0.32em"
                textAnchor="end"
                className="fill-campus-muted text-[11px] tabular-nums"
              >
                {t}
              </text>
            </g>
          ))}

          {buckets.map((b, i) =>
            i === n - 1 || (i % labelEvery === 0 && n - 1 - i >= labelEvery / 2) ? (
              <text
                key={i}
                x={x(i)}
                y={height - 8}
                textAnchor={n > 1 && i === 0 ? 'start' : n > 1 && i === n - 1 ? 'end' : 'middle'}
                className="fill-campus-muted text-[11px]"
              >
                {b.label}
              </text>
            ) : null
          )}

          {series.map((s, si) => {
            const pts = buckets.map((b, i) => [x(i), y(b.values[si])] as const)
            const line = pts.map(([px, py], i) => `${i ? 'L' : 'M'}${px},${py}`).join(' ')
            const area = `${line} L${x(n - 1)},${y(0)} L${x(0)},${y(0)} Z`
            return (
              <g key={s.name}>
                <path d={area} fill={s.color} opacity={0.1} />
                <path
                  d={line}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              </g>
            )
          })}

          {hover !== null ? (
            <line
              x1={x(hover)}
              x2={x(hover)}
              y1={m.t}
              y2={m.t + innerH}
              stroke="var(--viz-axis)"
              strokeWidth={1}
            />
          ) : null}

          {series.map((s, si) => {
            const i = hover ?? n - 1
            return (
              <circle
                key={s.name}
                cx={x(i)}
                cy={y(buckets[i].values[si])}
                r={4}
                fill={s.color}
                stroke="var(--campus-surface)"
                strokeWidth={2}
              />
            )
          })}

          {hover === null
            ? ends.map((e) => (
                <text
                  key={e.si}
                  x={x(n - 1) + 10}
                  y={e.y}
                  dy="0.32em"
                  className="fill-campus-ink text-[11px] font-semibold tabular-nums"
                >
                  {e.v}
                </text>
              ))
            : null}

          <rect
            x={m.l}
            y={m.t}
            width={innerW}
            height={innerH}
            fill="transparent"
            onMouseMove={onMove}
            onMouseLeave={() => setHover(null)}
          />
        </svg>
      ) : null}
      <Tooltip
        containerWidth={width}
        tip={
          hb && hover !== null
            ? {
                x: x(hover),
                y: m.t,
                content: (
                  <>
                    <p className="mb-1 font-semibold text-campus-ink">{hb.full}</p>
                    {series.map((s, si) => (
                      <TipRow key={s.name} color={s.color} name={s.name} value={hb.values[si]} />
                    ))}
                  </>
                ),
              }
            : null
        }
      />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Horizontal bar list (single or stacked)                             */
/* ------------------------------------------------------------------ */

export const BarList = ({
  rows,
  series,
}: {
  rows: { label: string; values: number[] }[]
  series: Series[]
}) => {
  const [ref, width] = useWidth<HTMLDivElement>()
  const [tip, setTip] = useState<Tip>(null)
  const max = Math.max(1, ...rows.map((r) => r.values.reduce((a, b) => a + b, 0)))

  if (rows.length === 0) return <ChartEmpty />

  return (
    <div ref={ref} className="relative" onMouseLeave={() => setTip(null)}>
      <ul className="space-y-2.5">
        {rows.map((row) => {
          const total = row.values.reduce((a, b) => a + b, 0)
          return (
            <li
              key={row.label}
              className="group grid grid-cols-[minmax(84px,30%)_1fr] items-center gap-3 rounded-md px-1 py-0.5 hover:bg-campus-mist/60"
              onMouseMove={(e) => {
                const box = ref.current?.getBoundingClientRect()
                if (!box) return
                setTip({
                  x: e.clientX - box.left,
                  y: e.clientY - box.top,
                  content: (
                    <>
                      <p className="mb-1 font-semibold text-campus-ink">{row.label}</p>
                      {series.length > 1
                        ? series.map((s, si) => (
                            <TipRow key={s.name} color={s.color} name={s.name} value={row.values[si]} />
                          ))
                        : null}
                      <TipRow name="Total" value={total} />
                    </>
                  ),
                })
              }}
            >
              <span className="truncate text-sm text-campus-muted" title={row.label}>
                {row.label}
              </span>
              <div className="flex items-center gap-2">
                <div
                  className="flex h-3.5 gap-0.5"
                  style={{ width: `${(total / max) * 85}%` }}
                >
                  {row.values.map((v, si) =>
                    v > 0 ? (
                      <span
                        key={si}
                        className="h-full last:rounded-r-sm"
                        style={{ flexGrow: v, flexBasis: 0, background: series[si].color }}
                      />
                    ) : null
                  )}
                </div>
                <span className="text-xs font-semibold tabular-nums text-campus-ink">{total}</span>
              </div>
            </li>
          )
        })}
      </ul>
      <Tooltip tip={tip} containerWidth={width} />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Column chart (distribution)                                         */
/* ------------------------------------------------------------------ */

export const ColumnChart = ({
  bins,
  color,
  unit,
  height = 200,
}: {
  bins: { label: string; value: number }[]
  color: string
  unit: string
  height?: number
}) => {
  const [ref, width] = useWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)
  const m = { t: 20, r: 8, b: 26, l: 8 }
  const innerW = Math.max(0, width - m.l - m.r)
  const innerH = height - m.t - m.b
  const max = Math.max(1, ...bins.map((b) => b.value))
  const band = innerW / Math.max(1, bins.length)
  const barW = Math.min(24, band * 0.6)
  const total = bins.reduce((s, b) => s + b.value, 0)

  if (total === 0) return <ChartEmpty />

  return (
    <div ref={ref} className="relative w-full" style={{ height }}>
      {width > 0 ? (
        <svg width={width} height={height} role="img" aria-label="Distribution">
          <line
            x1={m.l}
            x2={m.l + innerW}
            y1={m.t + innerH}
            y2={m.t + innerH}
            stroke="var(--viz-axis)"
          />
          {bins.map((b, i) => {
            const h = (b.value / max) * innerH
            const cx = m.l + band * i + band / 2
            const x0 = cx - barW / 2
            const y0 = m.t + innerH - h
            const r = Math.min(4, h)
            return (
              <g
                key={b.label}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
              >
                <rect
                  x={m.l + band * i}
                  y={m.t}
                  width={band}
                  height={innerH}
                  fill={hover === i ? 'var(--viz-grid)' : 'transparent'}
                  opacity={0.6}
                />
                {h > 0 ? (
                  <path
                    d={`M${x0},${m.t + innerH} V${y0 + r} Q${x0},${y0} ${x0 + r},${y0} H${x0 + barW - r} Q${x0 + barW},${y0} ${x0 + barW},${y0 + r} V${m.t + innerH} Z`}
                    fill={color}
                  />
                ) : null}
                <text
                  x={cx}
                  y={y0 - 6}
                  textAnchor="middle"
                  className="fill-campus-ink text-[11px] font-semibold tabular-nums"
                >
                  {b.value}
                </text>
                <text
                  x={cx}
                  y={height - 8}
                  textAnchor="middle"
                  className="fill-campus-muted text-[11px]"
                >
                  {b.label}
                </text>
              </g>
            )
          })}
        </svg>
      ) : null}
      <Tooltip
        containerWidth={width}
        tip={
          hover !== null
            ? {
                x: m.l + band * hover + band / 2,
                y: m.t,
                content: (
                  <>
                    <p className="mb-1 font-semibold text-campus-ink">{bins[hover].label}</p>
                    <TipRow name={unit} value={bins[hover].value} />
                    <TipRow
                      name="Share"
                      value={`${Math.round((bins[hover].value / total) * 100)}%`}
                    />
                  </>
                ),
              }
            : null
        }
      />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Segmented bar with status legend (part-to-whole)                    */
/* ------------------------------------------------------------------ */

export type Segment = { label: string; value: number; color: string; icon: ReactNode }

export const SegmentedBar = ({ segments }: { segments: Segment[] }) => {
  const total = segments.reduce((s, x) => s + x.value, 0)
  const [hover, setHover] = useState<string | null>(null)
  if (total === 0) return <ChartEmpty message="No claims in this period." />

  return (
    <div className="space-y-4">
      <div className="flex h-5 gap-0.5 overflow-hidden rounded-sm">
        {segments
          .filter((s) => s.value > 0)
          .map((s) => (
            <span
              key={s.label}
              className="h-full transition-opacity"
              style={{
                flexGrow: s.value,
                flexBasis: 0,
                background: s.color,
                opacity: hover && hover !== s.label ? 0.35 : 1,
              }}
              title={`${s.label}: ${s.value}`}
              onMouseEnter={() => setHover(s.label)}
              onMouseLeave={() => setHover(null)}
            />
          ))}
      </div>
      <ul className="grid grid-cols-3 gap-2">
        {segments.map((s) => (
          <li
            key={s.label}
            className={cn(
              'rounded-lg border border-campus-border px-3 py-2 transition-colors',
              hover === s.label && 'bg-campus-mist'
            )}
            onMouseEnter={() => setHover(s.label)}
            onMouseLeave={() => setHover(null)}
          >
            <p className="flex items-center gap-1.5 text-xs text-campus-muted">
              <span style={{ color: s.color }} className="flex h-3.5 w-3.5 items-center">
                {s.icon}
              </span>
              {s.label}
            </p>
            <p className="mt-1 text-lg font-semibold tabular-nums text-campus-ink">
              {s.value}
              <span className="ml-1 text-xs font-normal text-campus-muted">
                {Math.round((s.value / total) * 100)}%
              </span>
            </p>
          </li>
        ))}
      </ul>
    </div>
  )
}
