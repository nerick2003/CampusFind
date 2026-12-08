'use client'

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth } from '@/contexts/auth-context'
import { cn } from '@/lib/utils'
import { NotificationBell } from '@/components/layout/notification-bell'
import { useTheme } from '@/components/layout/theme-toggle'
import {
  BellIcon,
  ChartIcon,
  ChatIcon,
  ChevronRightIcon,
  HomeIcon,
  LogOutIcon,
  MoonIcon,
  PackageIcon,
  PlusIcon,
  SearchIcon,
  SettingsIcon,
  ShieldCheckIcon,
  SunIcon,
  TagIcon,
  XIcon,
} from '@/components/ui/icons'

type IconType = (p: React.SVGProps<SVGSVGElement>) => React.ReactElement

const navItems: Array<{ href: string; label: string; icon: IconType }> = [
  { href: '/dashboard', label: 'Dashboard', icon: HomeIcon },
  { href: '/search', label: 'Search', icon: SearchIcon },
  { href: '/claims', label: 'Claims', icon: ShieldCheckIcon },
  { href: '/chat', label: 'Assistant', icon: ChatIcon },
]

const tabItems: Array<{ href: string; label: string; icon: IconType }> = [
  { href: '/dashboard', label: 'Home', icon: HomeIcon },
  { href: '/search', label: 'Search', icon: SearchIcon },
  { href: '/claims', label: 'Claims', icon: ShieldCheckIcon },
  { href: '/chat', label: 'Assistant', icon: ChatIcon },
]

const isActivePath = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(`${href}/`)

const initialsFromName = (name?: string) => {
  if (!name?.trim()) return 'U'
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase()
}

type SheetName = 'report' | 'account' | null

export const AppShell = ({ children }: { children: React.ReactNode }) => {
  const pathname = usePathname()
  const { profile, logout } = useAuth()
  const { isDark, toggle: toggleTheme } = useTheme()
  const [sheet, setSheet] = useState<SheetName>(null)
  const closeSheet = useCallback(() => setSheet(null), [])

  useEffect(() => {
    setSheet(null)
  }, [pathname])

  const initials = initialsFromName(profile?.name)
  const isReportPath = pathname.startsWith('/items/lost/new') || pathname.startsWith('/items/found/new')

  return (
    <div className="min-h-screen overflow-x-hidden bg-campus-canvas text-campus-ink">
      <header className="sticky top-0 z-40 border-b border-campus-border/80 bg-campus-surface/90 pt-[env(safe-area-inset-top)] shadow-[0_1px_0_rgba(15,31,28,0.04)] backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 md:grid md:h-16 md:grid-cols-[1fr_auto_1fr] md:gap-6 lg:px-6">
          {/* Left: brand */}
          <Link
            href="/dashboard"
            className="group flex min-w-0 items-center gap-2.5 justify-self-start"
            aria-label="CampusFind home"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-campus-teal text-sm font-bold tracking-tight text-white shadow-sm transition group-hover:bg-campus-teal-dark">
              CF
            </span>
            <span className="font-display text-lg font-semibold tracking-tight text-campus-ink md:hidden lg:inline">
              CampusFind
            </span>
          </Link>

          {/* Center: segmented nav */}
          <nav
            className="hidden items-center gap-1 rounded-full border border-campus-border/70 bg-campus-mist/70 p-1 md:flex"
            aria-label="Main"
          >
            {navItems.map((item) => (
              <NavPill key={item.href} {...item} active={isActivePath(pathname, item.href)} />
            ))}
            {profile?.role === 'admin' ? (
              <NavPill
                href="/admin"
                label="Admin"
                icon={ChartIcon}
                active={isActivePath(pathname, '/admin')}
              />
            ) : null}
          </nav>

          {/* Right: actions */}
          <div className="flex items-center gap-1.5 justify-self-end sm:gap-2">
            <ReportMenu />

            <NotificationBell />

            {/* Mobile: avatar opens the account sheet */}
            <button
              type="button"
              onClick={() => setSheet('account')}
              aria-label="Open account menu"
              aria-haspopup="dialog"
              className="flex h-10 w-10 items-center justify-center rounded-full transition active:scale-95 md:hidden"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-campus-sky text-xs font-semibold text-campus-teal-dark ring-1 ring-campus-border">
                {initials}
              </span>
            </button>

            {/* Desktop: avatar opens the account menu */}
            <AccountMenu
              initials={initials}
              name={profile?.name ?? 'User'}
              role={profile?.role ?? 'member'}
              isAdmin={profile?.role === 'admin'}
              isDark={isDark}
              onToggleTheme={toggleTheme}
              onLogout={() => void logout()}
            />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-5 sm:pt-8 md:pb-10 md:pt-10">
        {children}
      </main>

      {/* Mobile bottom tab bar */}
      <nav
        data-mobile-tabbar
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-campus-border/80 bg-campus-surface/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(15,31,28,0.06)] backdrop-blur-md md:hidden"
      >
        <ul className="mx-auto grid h-16 max-w-md grid-cols-5 items-stretch px-1">
          {tabItems.slice(0, 2).map((item) => (
            <TabLink key={item.href} {...item} active={isActivePath(pathname, item.href)} />
          ))}
          <li className="flex items-start justify-center">
            <button
              type="button"
              onClick={() => setSheet('report')}
              aria-label="Report an item"
              aria-haspopup="dialog"
              className={cn(
                '-mt-5 flex h-14 w-14 items-center justify-center rounded-full bg-campus-teal text-white shadow-lg shadow-campus-teal/30 ring-4 ring-campus-canvas transition active:scale-95',
                (sheet === 'report' || isReportPath) && 'bg-campus-teal-dark'
              )}
            >
              <PlusIcon
                className={cn('h-6 w-6 transition', sheet === 'report' && 'rotate-45')}
                strokeWidth={2.25}
              />
            </button>
          </li>
          {tabItems.slice(2).map((item) => (
            <TabLink key={item.href} {...item} active={isActivePath(pathname, item.href)} />
          ))}
        </ul>
      </nav>

      <BottomSheet
        open={sheet === 'report'}
        onClose={closeSheet}
        title="What would you like to report?"
      >
        <div className="grid gap-3">
          <SheetOption
            href="/items/lost/new"
            icon={TagIcon}
            title="I lost something"
            description="Describe it so we can match it with found items"
            tone="lost"
          />
          <SheetOption
            href="/items/found/new"
            icon={PackageIcon}
            title="I found something"
            description="Help return an item to its owner"
            tone="found"
          />
        </div>
      </BottomSheet>

      <BottomSheet open={sheet === 'account'} onClose={closeSheet} title="Account">
        <div className="mb-4 flex items-center gap-3 rounded-2xl bg-campus-mist px-4 py-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-campus-sky text-sm font-semibold text-campus-teal-dark ring-1 ring-campus-border">
            {initials}
          </div>
          <div className="min-w-0">
            <p className="truncate font-semibold text-campus-ink">{profile?.name ?? 'User'}</p>
            <p className="truncate text-sm capitalize text-campus-muted">
              {profile?.role ?? 'member'}
            </p>
          </div>
        </div>

        <ul className="overflow-hidden rounded-2xl border border-campus-border bg-campus-surface">
          <SheetRow href="/settings" icon={SettingsIcon} label="Account settings" />
          <SheetRow href="/notifications" icon={BellIcon} label="Notifications" />
          {profile?.role === 'admin' ? (
            <SheetRow href="/admin" icon={ChartIcon} label="Admin dashboard" />
          ) : null}
          <li>
            <button
              type="button"
              onClick={toggleTheme}
              role="switch"
              aria-checked={isDark}
              className="flex min-h-13 w-full items-center gap-3 px-4 text-left text-[15px] font-medium text-campus-ink transition active:bg-campus-mist"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-campus-sky text-campus-teal">
                {isDark ? <SunIcon className="h-4 w-4" /> : <MoonIcon className="h-4 w-4" />}
              </span>
              <span className="flex-1">Dark mode</span>
              <span
                aria-hidden
                className={cn(
                  'relative h-6 w-10 rounded-full transition',
                  isDark ? 'bg-campus-teal' : 'bg-campus-border'
                )}
              >
                <span
                  className={cn(
                    'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all',
                    isDark ? 'left-[1.125rem]' : 'left-0.5'
                  )}
                />
              </span>
            </button>
          </li>
        </ul>

        <button
          type="button"
          onClick={() => void logout()}
          className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-campus-border text-[15px] font-semibold text-red-600 transition active:bg-red-50 dark:text-red-400"
        >
          <LogOutIcon className="h-4 w-4" />
          Sign out
        </button>
      </BottomSheet>
    </div>
  )
}

const NavPill = ({
  href,
  label,
  icon: Icon,
  active,
}: {
  href: string
  label: string
  icon: IconType
  active: boolean
}) => (
  <Link
    href={href}
    aria-current={active ? 'page' : undefined}
    className={cn(
      'inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition',
      active
        ? 'bg-campus-surface text-campus-teal-dark shadow-sm ring-1 ring-campus-border/70'
        : 'text-campus-muted hover:bg-campus-surface/60 hover:text-campus-ink'
    )}
  >
    <Icon className="hidden h-4 w-4 lg:block" strokeWidth={active ? 2.1 : 1.8} />
    {label}
  </Link>
)

/** Open/close state for a desktop dropdown: closes on outside click, Escape and navigation. */
const useDropdown = () => {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const pathname = usePathname()

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!open) return
    const handlePointer = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false)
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

  return { open, setOpen, ref }
}

const menuPanelClass =
  'absolute right-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-xl border border-campus-border bg-campus-surface p-1.5 shadow-xl'

const menuItemClass =
  'flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left text-sm font-medium text-campus-ink transition hover:bg-campus-mist'

const ReportMenu = () => {
  const { open, setOpen, ref } = useDropdown()
  const menuId = useId()

  return (
    <div ref={ref} className="relative hidden md:block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-campus-teal pl-3 pr-3.5 text-[13px] font-semibold text-white shadow-sm transition hover:bg-campus-teal-dark"
      >
        <PlusIcon
          className={cn('h-4 w-4 transition', open && 'rotate-45')}
          strokeWidth={2.25}
        />
        Report
      </button>

      {open ? (
        <div id={menuId} role="menu" className={menuPanelClass}>
          <Link href="/items/lost/new" role="menuitem" className={cn(menuItemClass, 'py-2.5')}>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-700">
              <TagIcon className="h-4.5 w-4.5" />
            </span>
            <span className="min-w-0">
              <span className="block">Lost item</span>
              <span className="block text-xs font-normal text-campus-muted">
                I lost something
              </span>
            </span>
          </Link>
          <Link href="/items/found/new" role="menuitem" className={cn(menuItemClass, 'py-2.5')}>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <PackageIcon className="h-4.5 w-4.5" />
            </span>
            <span className="min-w-0">
              <span className="block">Found item</span>
              <span className="block text-xs font-normal text-campus-muted">
                I found something
              </span>
            </span>
          </Link>
        </div>
      ) : null}
    </div>
  )
}

const AccountMenu = ({
  initials,
  name,
  role,
  isAdmin,
  isDark,
  onToggleTheme,
  onLogout,
}: {
  initials: string
  name: string
  role: string
  isAdmin: boolean
  isDark: boolean
  onToggleTheme: () => void
  onLogout: () => void
}) => {
  const { open, setOpen, ref } = useDropdown()
  const menuId = useId()

  return (
    <div ref={ref} className="relative hidden md:block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Account menu"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        className={cn(
          'flex items-center gap-2 rounded-full p-0.5 transition hover:bg-campus-mist xl:pr-3',
          open && 'bg-campus-mist'
        )}
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-campus-sky text-xs font-semibold text-campus-teal-dark ring-1 ring-campus-border">
          {initials}
        </span>
        <span className="hidden max-w-32 truncate text-sm font-medium text-campus-ink xl:block">
          {name}
        </span>
      </button>

      {open ? (
        <div id={menuId} role="menu" className={menuPanelClass}>
          <div className="mb-1 flex items-center gap-3 border-b border-campus-border/70 px-2.5 pb-3 pt-2">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-campus-sky text-sm font-semibold text-campus-teal-dark ring-1 ring-campus-border">
              {initials}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-campus-ink">{name}</span>
              <span className="block truncate text-xs capitalize text-campus-muted">{role}</span>
            </span>
          </div>

          <Link href="/settings" role="menuitem" className={menuItemClass}>
            <SettingsIcon className="h-4 w-4 text-campus-muted" />
            Account settings
          </Link>
          <Link href="/notifications" role="menuitem" className={menuItemClass}>
            <BellIcon className="h-4 w-4 text-campus-muted" />
            Notifications
          </Link>
          {isAdmin ? (
            <Link href="/admin" role="menuitem" className={menuItemClass}>
              <ChartIcon className="h-4 w-4 text-campus-muted" />
              Admin dashboard
            </Link>
          ) : null}
          <button
            type="button"
            role="menuitemcheckbox"
            aria-checked={isDark}
            onClick={onToggleTheme}
            className={menuItemClass}
          >
            {isDark ? (
              <SunIcon className="h-4 w-4 text-campus-muted" />
            ) : (
              <MoonIcon className="h-4 w-4 text-campus-muted" />
            )}
            <span className="flex-1">Dark mode</span>
            <span
              aria-hidden
              className={cn(
                'relative h-5 w-8 rounded-full transition',
                isDark ? 'bg-campus-teal' : 'bg-campus-border'
              )}
            >
              <span
                className={cn(
                  'absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all',
                  isDark ? 'left-3.5' : 'left-0.5'
                )}
              />
            </span>
          </button>

          <div className="my-1 h-px bg-campus-border/70" aria-hidden />

          <button
            type="button"
            role="menuitem"
            onClick={onLogout}
            className={cn(menuItemClass, 'text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10')}
          >
            <LogOutIcon className="h-4 w-4" />
            Sign out
          </button>
        </div>
      ) : null}
    </div>
  )
}

const TabLink = ({
  href,
  label,
  icon: Icon,
  active,
}: {
  href: string
  label: string
  icon: IconType
  active: boolean
}) => (
  <li>
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex h-full flex-col items-center justify-center gap-1 text-[11px] font-medium transition active:scale-95',
        active ? 'text-campus-teal' : 'text-campus-muted'
      )}
    >
      <span
        className={cn(
          'flex h-7 w-12 items-center justify-center rounded-full transition',
          active && 'bg-campus-sky'
        )}
      >
        <Icon className="h-[22px] w-[22px]" strokeWidth={active ? 2.1 : 1.75} />
      </span>
      {label}
    </Link>
  </li>
)

const BottomSheet = ({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
}) => {
  const titleId = useId()

  useEffect(() => {
    if (!open) return
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKey)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKey)
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[60] md:hidden">
      <button
        type="button"
        aria-label="Close"
        tabIndex={-1}
        onClick={onClose}
        className="sheet-backdrop absolute inset-0 bg-black/40 backdrop-blur-[2px]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="sheet-panel absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-3xl bg-campus-canvas px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-2 shadow-2xl"
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-campus-border" aria-hidden />
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id={titleId} className="font-display text-xl font-semibold text-campus-ink">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-campus-mist text-campus-muted transition active:scale-95"
          >
            <XIcon className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

const SheetOption = ({
  href,
  icon: Icon,
  title,
  description,
  tone,
}: {
  href: string
  icon: IconType
  title: string
  description: string
  tone: 'lost' | 'found'
}) => (
  <Link
    href={href}
    className="flex items-center gap-4 rounded-2xl border border-campus-border bg-campus-surface p-4 shadow-sm transition active:scale-[0.98]"
  >
    <span
      className={cn(
        'flex h-12 w-12 shrink-0 items-center justify-center rounded-xl',
        tone === 'lost' ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'
      )}
    >
      <Icon className="h-6 w-6" />
    </span>
    <span className="min-w-0 flex-1">
      <span className="block font-semibold text-campus-ink">{title}</span>
      <span className="mt-0.5 block text-sm text-campus-muted">{description}</span>
    </span>
    <ChevronRightIcon className="h-5 w-5 shrink-0 text-campus-muted" />
  </Link>
)

const SheetRow = ({ href, icon: Icon, label }: { href: string; icon: IconType; label: string }) => (
  <li className="border-b border-campus-border/70">
    <Link
      href={href}
      className="flex min-h-13 items-center gap-3 px-4 text-[15px] font-medium text-campus-ink transition active:bg-campus-mist"
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-campus-sky text-campus-teal">
        <Icon className="h-4 w-4" />
      </span>
      <span className="flex-1">{label}</span>
      <ChevronRightIcon className="h-4 w-4 text-campus-muted" />
    </Link>
  </li>
)
