'use client'

import { useEffect, useState } from 'react'
import { listItems } from '@/lib/services/items'
import { ITEM_CATEGORIES } from '@/lib/utils'
import { ItemCard } from '@/components/items/item-card'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/ui/page-header'
import { Surface } from '@/components/ui/surface'
import { EmptyState } from '@/components/ui/empty-state'
import type { ItemCategory, ItemType, LostFoundItem } from '@/types'

export default function SearchPage() {
  const [items, setItems] = useState<LostFoundItem[]>([])
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [type, setType] = useState<ItemType | ''>('')
  const [category, setCategory] = useState<ItemCategory | ''>('')
  const [loaded, setLoaded] = useState(false)

  const load = async () => {
    setError('')
    try {
      const result = await listItems({
        type: type || undefined,
        category: category || undefined,
        search: search || undefined,
      })
      setItems(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed')
    } finally {
      setLoaded(true)
    }
  }

  useEffect(() => {
    void load()
    // initial load only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="page-stack">
      <PageHeader
        title="Search listings"
        description="Filter by type, category, and keywords across campus reports."
      />

      <Surface
        as="form"
        className="grid gap-3 md:grid-cols-4"
        onSubmit={(e) => {
          e.preventDefault()
          void load()
        }}
      >
        <Input
          label="Keywords"
          name="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="backpack, library..."
        />
        <Select
          label="Type"
          name="type"
          value={type}
          onChange={(e) => setType(e.target.value as ItemType | '')}
          options={[
            { value: '', label: 'All' },
            { value: 'lost', label: 'Lost' },
            { value: 'found', label: 'Found' },
          ]}
        />
        <Select
          label="Category"
          name="category"
          value={category}
          onChange={(e) => setCategory(e.target.value as ItemCategory | '')}
          options={[
            { value: '', label: 'All' },
            ...ITEM_CATEGORIES.map((c) => ({
              value: c,
              label: c.charAt(0).toUpperCase() + c.slice(1),
            })),
          ]}
        />
        <div className="flex items-end">
          <Button type="submit" className="w-full">
            Search
          </Button>
        </div>
      </Surface>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      {loaded && items.length === 0 ? (
        <EmptyState
          title="No matching items"
          description="No items match your filters. Try broader keywords or clear a filter."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  )
}
