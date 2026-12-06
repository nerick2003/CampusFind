'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/contexts/auth-context'
import { listItems } from '@/lib/services/items'
import { listNotifications } from '@/lib/services/notifications'
import { ItemCard } from '@/components/items/item-card'
import { PageHeader } from '@/components/ui/page-header'
import { Surface } from '@/components/ui/surface'
import { EmptyState } from '@/components/ui/empty-state'
import { LinkButton } from '@/components/ui/button'
import type { AppNotification, LostFoundItem } from '@/types'

export default function DashboardPage() {
  const { profile } = useAuth()
  const [myItems, setMyItems] = useState<LostFoundItem[]>([])
  const [recent, setRecent] = useState<LostFoundItem[]>([])
  const [notices, setNotices] = useState<AppNotification[]>([])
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
        setMyItems(mine.slice(0, 4))
        setRecent(all.slice(0, 6))
        setNotices(notes.filter((n) => !n.read).slice(0, 5))
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load dashboard')
      }
    }
    void load()
  }, [profile])

  return (
    <div className="page-stack">
      <PageHeader
        title={`Welcome, ${profile?.name ?? ''}`}
        description="Report lost or found items, review potential matches, and verify ownership before release."
        actions={
          <>
            <LinkButton href="/items/lost/new">Report lost item</LinkButton>
            <LinkButton href="/items/found/new" variant="secondary">
              Report found item
            </LinkButton>
            <LinkButton href="/chat" variant="ghost">
              Ask campus assistant
            </LinkButton>
          </>
        }
      />

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      {notices.length > 0 ? (
        <Surface as="section">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-campus-ink">Unread notifications</h2>
            <Link href="/notifications" className="text-sm font-medium text-campus-teal">
              View all
            </Link>
          </div>
          <ul className="divide-y divide-campus-border">
            {notices.map((n) => (
              <li key={n.id} className="py-2.5 text-sm text-campus-muted first:pt-0 last:pb-0">
                {n.message}
              </li>
            ))}
          </ul>
        </Surface>
      ) : null}

      <section>
        <h2 className="mb-4 text-lg font-semibold text-campus-ink">Your recent reports</h2>
        {myItems.length === 0 ? (
          <EmptyState
            title="No reports yet"
            description="You have not reported any items yet."
            action={<LinkButton href="/items/lost/new">Report a lost item</LinkButton>}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {myItems.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-4 text-lg font-semibold text-campus-ink">Campus listings</h2>
        {recent.length === 0 ? (
          <EmptyState
            title="No listings yet"
            description="Campus reports will appear here as they are submitted."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recent.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
