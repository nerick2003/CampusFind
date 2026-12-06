'use client'

import { useEffect, useId, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth } from '@/contexts/auth-context'
import { cn } from '@/lib/utils'
import { Button, LinkButton } from '@/components/ui/button'
import { NotificationBell } from '@/components/layout/notification-bell'

const navItems = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/search', label: 'Search' },
  { href: '/claims', label: 'Claims' },
  { href: '/chat', label: 'Assistant' },
]

const isActivePath = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(`${href}/`)

const initialsFromName = (name?: string) => {
  if (!name?.trim()) return 'U'
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase()
}

export const AppShell = ({ children }: { children: React.ReactNode }) => {
  const pathname = usePathname()
  const { profile, logout } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuId = useId()

  useEffect(() => {
    setMenuOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!menuOpen) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [menuOpen])

  const navLinkClass = (href: string) =>
    cn(
      'relative inline-flex min-h-9 items-center rounded-md px-2.5 text-[13px] font-medium tracking-wide transition',
      isActivePath(pathname, href)
        ? 'bg-campus-sky text-campus-teal-dark'
        : 'text-campus-muted hover:bg-campus-mist hover:text-campus-ink'
    )

  return (
    <div className="min-h-screen overflow-x-hidden bg-campus-canvas text-campus-ink">
      <header className="sticky top-0 z-40 border-b border-campus-border/80 bg-campus-surface/90 shadow-[0_1px_0_rgba(15,31,28,0.04)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 lg:gap-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-campus-border text-campus-ink transition hover:bg-campus-mist md:hidden"
              aria-expanded={menuOpen}
              aria-controls={menuId}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span className="sr-only">{menuOpen ? 'Close menu' : 'Open menu'}</span>
              <span aria-hidden className="flex flex-col gap-1.5">
                <span
                  className={cn(
                    'block h-0.5 w-4 bg-current transition',
                    menuOpen && 'translate-y-[7px] rotate-45'
                  )}
                />
                <span
                  className={cn(
                    'block h-0.5 w-4 bg-current transition',
                    menuOpen && 'opacity-0'
                  )}
                />
                <span
                  className={cn(
                    'block h-0.5 w-4 bg-current transition',
                    menuOpen && '-translate-y-[7px] -rotate-45'
                  )}
                />
              </span>
            </button>

            <Link
              href="/dashboard"
              className="group flex min-w-0 items-center gap-2.5"
              aria-label="CampusFind home"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-campus-teal text-sm font-bold tracking-tight text-white shadow-sm transition group-hover:bg-campus-teal-dark">
                CF
              </span>
              <span className="font-display text-lg font-semibold tracking-tight text-campus-ink">
                CampusFind
              </span>
            </Link>
          </div>

          <nav
            className="hidden min-w-0 flex-1 items-center justify-center gap-0.5 md:flex"
            aria-label="Main"
          >
            {navItems.map((item) => (
              <Link key={item.href} href={item.href} className={navLinkClass(item.href)}>
                {item.label}
              </Link>
            ))}
            {profile?.role === 'admin' ? (
              <Link href="/admin" className={navLinkClass('/admin')}>
                Admin
              </Link>
            ) : null}
          </nav>

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <div className="hidden items-center gap-1.5 md:flex">
              <LinkButton
                href="/items/lost/new"
                variant="primary"
                className="h-9 min-h-9 px-3 text-xs"
              >
                Report lost
              </LinkButton>
              <LinkButton
                href="/items/found/new"
                variant="secondary"
                className="h-9 min-h-9 px-3 text-xs"
              >
                Report found
              </LinkButton>
            </div>

            <div className="hidden h-6 w-px bg-campus-border md:block" aria-hidden />

            <NotificationBell />

            <Link
              href="/settings"
              title="Account settings"
              aria-label="Account settings"
              className={cn(
                'hidden items-center gap-2.5 rounded-lg p-1 transition hover:bg-campus-mist sm:flex',
                isActivePath(pathname, '/settings') && 'bg-campus-mist'
              )}
            >
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-campus-sky text-xs font-semibold text-campus-teal-dark ring-1 ring-campus-border"
                aria-hidden
              >
                {initialsFromName(profile?.name)}
              </div>
              <div className="hidden min-w-0 leading-tight xl:block">
                <p className="truncate text-sm font-medium text-campus-ink">
                  {profile?.name ?? 'User'}
                </p>
                <p className="truncate text-xs capitalize text-campus-muted">
                  {profile?.role ?? 'member'}
                </p>
              </div>
            </Link>

            <Button
              variant="ghost"
              onClick={() => void logout()}
              type="button"
              className="h-9 min-h-9 px-2.5 text-xs text-campus-muted hover:text-campus-ink"
            >
              Sign out
            </Button>
          </div>
        </div>

        {menuOpen ? (
          <nav
            id={menuId}
            className="border-t border-campus-border bg-campus-surface md:hidden"
            aria-label="Mobile"
          >
            <div className="mx-auto max-w-7xl px-4 py-4">
              <div className="mb-4 flex items-center gap-3 rounded-lg bg-campus-mist/80 px-3 py-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-campus-sky text-sm font-semibold text-campus-teal-dark ring-1 ring-campus-border">
                  {initialsFromName(profile?.name)}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-campus-ink">
                    {profile?.name ?? 'User'}
                  </p>
                  <p className="truncate text-xs capitalize text-campus-muted">
                    {profile?.role ?? 'member'}
                  </p>
                </div>
              </div>

              <div className="mb-4 grid grid-cols-2 gap-2">
                <LinkButton href="/items/lost/new" className="w-full text-xs">
                  Report lost
                </LinkButton>
                <LinkButton href="/items/found/new" variant="secondary" className="w-full text-xs">
                  Report found
                </LinkButton>
              </div>

              <div className="flex flex-col gap-0.5">
                {navItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      'flex min-h-11 items-center rounded-md px-3 text-sm font-medium transition',
                      isActivePath(pathname, item.href)
                        ? 'bg-campus-sky text-campus-teal-dark'
                        : 'text-campus-muted hover:bg-campus-mist hover:text-campus-ink'
                    )}
                    onClick={() => setMenuOpen(false)}
                  >
                    {item.label}
                  </Link>
                ))}
                {profile?.role === 'admin' ? (
                  <Link
                    href="/admin"
                    className={cn(
                      'flex min-h-11 items-center rounded-md px-3 text-sm font-medium transition',
                      isActivePath(pathname, '/admin')
                        ? 'bg-campus-sky text-campus-teal-dark'
                        : 'text-campus-muted hover:bg-campus-mist hover:text-campus-ink'
                    )}
                    onClick={() => setMenuOpen(false)}
                  >
                    Admin
                  </Link>
                ) : null}
                <Link
                  href="/settings"
                  className={cn(
                    'flex min-h-11 items-center rounded-md px-3 text-sm font-medium transition',
                    isActivePath(pathname, '/settings')
                      ? 'bg-campus-sky text-campus-teal-dark'
                      : 'text-campus-muted hover:bg-campus-mist hover:text-campus-ink'
                  )}
                  onClick={() => setMenuOpen(false)}
                >
                  Settings
                </Link>
              </div>
            </div>
          </nav>
        ) : null}
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:py-10">{children}</main>
    </div>
  )
}
