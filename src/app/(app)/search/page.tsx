'use client'

import { useEffect, useMemo, useState } from 'react'
import { listItems } from '@/lib/services/items'
import { ITEM_CATEGORIES, cn } from '@/lib/utils'
import { ItemCard, ItemCardSkeleton } from '@/components/items/item-card'
import { PageHeader } from '@/components/ui/page-header'
import { Surface } from '@/components/ui/surface'
import { EmptyState } from '@/components/ui/empty-state'
import { Button } from '@/components/ui/button'
import { GridIcon, ListIcon, SearchIcon, XIcon } from '@/components/ui/icons'
import type { ItemCategory, ItemType, LostFoundItem } from '@/types'

type SortOrder = 'newest' | 'oldest' | 'title'
type Layout = 'grid' | 'list'

const TYPE_OPTIONS: Array<{ value: ItemType | ''; label: string }> = [
  { value: '', label: 'All' },
  { value: 'lost', label: 'Lost' },
  { value: 'found', label: 'Found' },
]

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

const time = (value: string) => {
  const t = new Date(value).getTime()
  return Number.isNaN(t) ? 0 : t
}

const chipClass = (active: boolean) =>
  cn(
    'shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal',
    active
      ? 'border-campus-teal bg-campus-teal text-white shadow-sm'
      : 'border-campus-border bg-campus-surface text-campus-muted hover:border-campus-teal/50 hover:text-campus-ink'
  )

export default function SearchPage() {
  const [items, setItems] = useState<LostFoundItem[]>([])
  const [error, setError] = useState('')
  const [loaded, setLoaded] = useState(false)
  const [search, setSearch] = useState('')
  const [type, setType] = useState<ItemType | ''>('')
  const [category, setCategory] = useState<ItemCategory | ''>('')
  const [sort, setSort] = useState<SortOrder>('newest')
  const [layout, setLayout] = useState<Layout>('grid')

  const load = async () => {
    setError('')
    setLoaded(false)
    try {
      setItems(await listItems())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed')
    } finally {
      setLoaded(true)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  // All filtering happens in memory so results update as you type or tap a filter.
  const results = useMemo(() => {
    const q = search.trim().toLowerCase()
    const filtered = items.filter((item) => {
      if (type && item.type !== type) return false
      if (category && item.category !== category) return false
      if (!q) return true
      return [item.title, item.description, item.location, item.color].some((field) =>
        (field ?? '').toLowerCase().includes(q)
      )
    })
    return filtered.sort((a, b) => {
      if (sort === 'title') return a.title.localeCompare(b.title)
      const diff = time(b.dateEvent) - time(a.dateEvent)
      return sort === 'newest' ? diff : -diff
    })
  }, [items, search, type, category, sort])

  const typeCounts = useMemo(
    () => ({
      '': items.length,
      lost: items.filter((i) => i.type === 'lost').length,
      found: items.filter((i) => i.type === 'found').length,
    }),
    [items]
  )

  const activeFilters = [
    search.trim() && { key: 'search', label: `“${search.trim()}”`, clear: () => setSearch('') },
    type && { key: 'type', label: capitalize(type), clear: () => setType('') },
    category && { key: 'category', label: capitalize(category), clear: () => setCategory('') },
  ].filter(Boolean) as Array<{ key: string; label: string; clear: () => void }>

  const clearAll = () => {
    setSearch('')
    setType('')
    setCategory('')
  }

  const gridClass =
    layout === 'grid' ? 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3' : 'flex flex-col gap-3'

  return (
    <div className="page-stack">
      <PageHeader
        title="Search listings"
        description="Browse lost and found reports from across campus. Results update as you type."
      />

      <Surface className="space-y-4">
        {/* Keyword search */}
        <form
          role="search"
          onSubmit={(e) => e.preventDefault()}
          className="relative"
        >
          <label htmlFor="search" className="sr-only">
            Search keywords
          </label>
          <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-campus-muted" />
          <input
            id="search"
            name="search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, description, location, or color…"
            className="w-full rounded-xl border border-campus-border bg-campus-canvas py-3 pl-11 pr-11 text-base text-campus-ink outline-none ring-campus-teal transition placeholder:text-campus-muted/70 focus:bg-campus-surface focus:ring-2 [&::-webkit-search-cancel-button]:hidden"
          />
          {search ? (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-campus-muted hover:bg-campus-mist hover:text-campus-ink"
              aria-label="Clear search"
            >
              <XIcon className="h-4 w-4" />
            </button>
          ) : null}
        </form>

        {/* Type + category filters */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div
            role="radiogroup"
            aria-label="Item type"
            className="flex w-full shrink-0 rounded-lg bg-campus-mist p-1 sm:inline-flex sm:w-auto sm:self-start"
          >
            {TYPE_OPTIONS.map((opt) => {
              const active = type === opt.value
              return (
                <button
                  key={opt.value || 'all'}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setType(opt.value)}
                  className={cn(
                    'flex flex-1 items-center justify-center gap-1.5 rounded-md px-3.5 py-2 text-sm font-semibold transition sm:flex-none sm:py-1.5',
                    active
                      ? 'bg-campus-surface text-campus-ink shadow-sm'
                      : 'text-campus-muted hover:text-campus-ink'
                  )}
                >
                  {opt.label}
                  {loaded ? (
                    <span className="text-xs font-medium text-campus-muted">
                      {typeCounts[opt.value]}
                    </span>
                  ) : null}
                </button>
              )
            })}
          </div>

          <div className="hidden h-6 w-px bg-campus-border lg:block" aria-hidden />

          <div
            className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:-mx-5 sm:px-5 lg:mx-0 lg:px-1 lg:pb-0"
            aria-label="Category"
          >
            <button type="button" className={chipClass(!category)} onClick={() => setCategory('')}>
              All categories
            </button>
            {ITEM_CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={category === c}
                className={chipClass(category === c)}
                onClick={() => setCategory(category === c ? '' : c)}
              >
                {capitalize(c)}
              </button>
            ))}
          </div>
        </div>
      </Surface>

      {/* Results toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <p className="text-sm text-campus-muted" aria-live="polite">
            {loaded ? (
              <>
                <span className="font-semibold text-campus-ink">{results.length}</span>{' '}
                {results.length === 1 ? 'result' : 'results'}
              </>
            ) : (
              'Loading listings…'
            )}
          </p>
          {activeFilters.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={f.clear}
              className="inline-flex items-center gap-1 rounded-full bg-campus-sky px-2.5 py-1 text-xs font-medium text-campus-teal-dark hover:bg-campus-sky/70"
              aria-label={`Remove filter ${f.label}`}
            >
              {f.label}
              <XIcon className="h-3 w-3" />
            </button>
          ))}
          {activeFilters.length > 1 ? (
            <button
              type="button"
              onClick={clearAll}
              className="text-xs font-medium text-campus-muted underline-offset-2 hover:text-campus-ink hover:underline"
            >
              Clear all
            </button>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="sort" className="sr-only">
            Sort by
          </label>
          <select
            id="sort"
            value={sort}
            onChange={(e) => setSort(e.target.value as SortOrder)}
            className="rounded-lg border border-campus-border bg-campus-surface px-3 py-2 text-sm text-campus-ink outline-none ring-campus-teal focus:ring-2"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="title">Title A–Z</option>
          </select>
          <div className="inline-flex rounded-lg border border-campus-border bg-campus-surface p-0.5">
            {(
              [
                { value: 'grid', label: 'Grid view', Icon: GridIcon },
                { value: 'list', label: 'List view', Icon: ListIcon },
              ] as const
            ).map(({ value, label, Icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => setLayout(value)}
                aria-label={label}
                aria-pressed={layout === value}
                className={cn(
                  'rounded-md p-1.5 transition',
                  layout === value
                    ? 'bg-campus-sky text-campus-teal-dark'
                    : 'text-campus-muted hover:text-campus-ink'
                )}
              >
                <Icon className="h-4 w-4" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {error ? (
        <EmptyState
          title="Couldn't load listings"
          description={error}
          action={
            <Button variant="secondary" onClick={() => void load()}>
              Try again
            </Button>
          }
        />
      ) : !loaded ? (
        <div className={gridClass}>
          {Array.from({ length: 6 }, (_, i) => (
            <ItemCardSkeleton key={i} layout={layout} />
          ))}
        </div>
      ) : results.length === 0 ? (
        <EmptyState
          title={items.length === 0 ? 'No listings yet' : 'No matching items'}
          description={
            items.length === 0
              ? 'Nothing has been reported on campus yet.'
              : 'Try broader keywords or remove a filter.'
          }
          action={
            activeFilters.length ? (
              <Button variant="secondary" onClick={clearAll}>
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className={gridClass}>
          {results.map((item) => (
            <ItemCard key={item.id} item={item} layout={layout} />
          ))}
        </div>
      )}
    </div>
  )
}
