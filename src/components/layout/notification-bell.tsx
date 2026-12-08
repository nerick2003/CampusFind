'use client'

import { useEffect, useId, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { formatDistanceToNow } from 'date-fns'
import { useAuth } from '@/contexts/auth-context'
import {
  markAllNotificationsRead,
  markNotificationRead,
  notificationHref,
  subscribeNotifications,
} from '@/lib/services/notifications'
import { BellIcon } from '@/components/ui/icons'
import { cn } from '@/lib/utils'
import type { AppNotification } from '@/types'

const MAX_VISIBLE = 6

const TYPE_LABELS: Record<string, string> = {
  match: 'Possible match',
  claim: 'New claim',
  claim_decision: 'Claim update',
}

const timeAgo = (value: string) => {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : formatDistanceToNow(date, { addSuffix: true })
}

export const NotificationBell = () => {
  const { profile } = useAuth()
  const router = useRouter()
  const pathname = usePathname()
  const [items, setItems] = useState<AppNotification[]>([])
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const panelId = useId()

  const unread = items.filter((n) => !n.read)
  const unreadCount = unread.length

  useEffect(() => {
    if (!profile) return
    return subscribeNotifications(profile.uid, setItems, (err) =>
      console.error('Notification listener failed', err)
    )
  }, [profile])

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!open) return
    const handlePointer = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handlePointer)
    window.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handlePointer)
      window.removeEventListener('keydown', handleKey)
    }
  }, [open])

  const handleSelect = (n: AppNotification) => {
    setOpen(false)
    if (!n.read) void markNotificationRead(n.id).catch(() => undefined)
    router.push(notificationHref(n))
  }

  const handleMarkAll = () => {
    void markAllNotificationsRead(unread.map((n) => n.id)).catch(() => undefined)
  }

  return (
    <div ref={containerRef} className="md:relative">
      <button
        type="button"
        className={cn(
          'relative inline-flex h-10 w-10 items-center md:h-9 md:w-9 justify-center rounded-full text-campus-muted transition hover:bg-campus-mist hover:text-campus-ink',
          open && 'bg-campus-mist text-campus-ink'
        )}
        aria-label={
          unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'
        }
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
      >
        <BellIcon className="h-5 w-5" />
        {unreadCount > 0 ? (
          <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-campus-surface">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          id={panelId}
          role="dialog"
          aria-label="Notifications"
          className="absolute inset-x-3 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-campus-border bg-campus-surface shadow-xl md:inset-x-auto md:right-0 md:w-88 md:rounded-xl"
        >
          <div className="flex items-center justify-between border-b border-campus-border/70 px-4 py-3">
            <p className="text-sm font-semibold text-campus-ink">
              Notifications
              {unreadCount > 0 ? (
                <span className="ml-2 text-xs font-medium text-campus-muted">
                  {unreadCount} unread
                </span>
              ) : null}
            </p>
            {unreadCount > 0 ? (
              <button
                type="button"
                onClick={handleMarkAll}
                className="text-xs font-semibold text-campus-teal hover:text-campus-teal-dark"
              >
                Mark all as read
              </button>
            ) : null}
          </div>

          {items.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-campus-mist text-campus-muted">
                <BellIcon className="h-5 w-5" />
              </span>
              <p className="text-sm font-medium text-campus-ink">No notifications yet</p>
              <p className="text-xs text-campus-muted">Match and claim updates will appear here.</p>
            </div>
          ) : (
            <ul className="max-h-[min(24rem,60dvh)] divide-y divide-campus-border/60 overflow-y-auto">
              {items.slice(0, MAX_VISIBLE).map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => handleSelect(n)}
                    className={cn(
                      'flex w-full gap-3 px-4 py-3 text-left transition hover:bg-campus-mist/70',
                      !n.read && 'bg-campus-sky/40'
                    )}
                  >
                    <span
                      className={cn(
                        'mt-1.5 h-2 w-2 shrink-0 rounded-full',
                        n.read ? 'bg-transparent' : 'bg-campus-teal'
                      )}
                      aria-hidden
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[11px] font-semibold uppercase tracking-wider text-campus-teal">
                        {TYPE_LABELS[n.type] ?? n.type.replace(/_/g, ' ')}
                      </span>
                      <span
                        className={cn(
                          'mt-0.5 block text-sm leading-snug',
                          n.read ? 'text-campus-muted' : 'font-medium text-campus-ink'
                        )}
                      >
                        {n.message}
                      </span>
                      <span className="mt-1 block text-xs text-campus-muted">
                        {timeAgo(n.createdAt)}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          <Link
            href="/notifications"
            className="block border-t border-campus-border/70 px-4 py-2.5 text-center text-sm font-semibold text-campus-teal hover:bg-campus-mist/70"
          >
            View all notifications
          </Link>
        </div>
      ) : null}
    </div>
  )
}
