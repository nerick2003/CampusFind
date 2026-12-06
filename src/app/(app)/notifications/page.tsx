'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/auth-context'
import {
  listNotifications,
  markNotificationRead,
} from '@/lib/services/notifications'
import { formatDate } from '@/lib/utils'
import type { AppNotification } from '@/types'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/ui/page-header'
import { Surface } from '@/components/ui/surface'
import { EmptyState } from '@/components/ui/empty-state'

export default function NotificationsPage() {
  const { profile } = useAuth()
  const [items, setItems] = useState<AppNotification[]>([])
  const [error, setError] = useState('')
  const [loaded, setLoaded] = useState(false)

  const load = async () => {
    if (!profile) return
    try {
      setItems(await listNotifications(profile.uid))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load notifications')
    } finally {
      setLoaded(true)
    }
  }

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile])

  const handleMarkRead = async (id: string) => {
    await markNotificationRead(id)
    await load()
  }

  return (
    <div className="page-stack">
      <PageHeader
        title="Notifications"
        description="Alerts for matches, claims, and verification decisions."
      />

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      {loaded && items.length === 0 ? (
        <EmptyState
          title="No notifications yet"
          description="You will see match and claim updates here."
        />
      ) : (
        <Surface className="overflow-hidden p-0 sm:p-0">
          <ul className="divide-y divide-campus-border">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex flex-col items-start justify-between gap-3 px-4 py-4 sm:flex-row sm:items-center sm:gap-4 sm:px-5"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium capitalize text-campus-teal">{item.type}</p>
                  <p className="mt-1 text-sm text-campus-ink">{item.message}</p>
                  <p className="mt-2 text-xs text-campus-muted">{formatDate(item.createdAt)}</p>
                </div>
                {!item.read ? (
                  <Button
                    variant="secondary"
                    type="button"
                    className="w-full shrink-0 sm:w-auto"
                    onClick={() => void handleMarkRead(item.id)}
                  >
                    Mark read
                  </Button>
                ) : (
                  <span className="text-xs text-campus-muted">Read</span>
                )}
              </li>
            ))}
          </ul>
        </Surface>
      )}
    </div>
  )
}
