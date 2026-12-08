'use client'

import { useCallback, useEffect, useState } from 'react'
import { MoonIcon, SunIcon } from '@/components/ui/icons'
import { THEME_STORAGE_KEY } from '@/lib/theme'

type Theme = 'light' | 'dark'

const THEME_EVENT = 'campusfind-theme-change'

/** Reads and toggles the theme; every component using it stays in sync. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme | null>(null)

  useEffect(() => {
    const sync = () =>
      setTheme(document.documentElement.classList.contains('dark') ? 'dark' : 'light')
    sync()
    window.addEventListener(THEME_EVENT, sync)
    return () => window.removeEventListener(THEME_EVENT, sync)
  }, [])

  const toggle = useCallback(() => {
    const next: Theme = document.documentElement.classList.contains('dark') ? 'light' : 'dark'
    document.documentElement.classList.toggle('dark', next === 'dark')
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next)
    } catch {
      // storage unavailable; theme still applies for this session
    }
    window.dispatchEvent(new Event(THEME_EVENT))
  }, [])

  return { theme, isDark: theme === 'dark', toggle }
}

export function ThemeToggle() {
  const { theme, isDark, toggle } = useTheme()
  const label = isDark ? 'Switch to light theme' : 'Switch to dark theme'

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className="theme-fab fixed bottom-4 right-4 z-50 flex h-11 w-11 items-center justify-center rounded-full border border-campus-border bg-campus-surface text-campus-teal shadow-lg transition hover:bg-campus-mist sm:bottom-6 sm:right-6"
      style={{ visibility: theme ? 'visible' : 'hidden' }}
    >
      {isDark ? <SunIcon className="h-5 w-5" /> : <MoonIcon className="h-5 w-5" />}
    </button>
  )
}
