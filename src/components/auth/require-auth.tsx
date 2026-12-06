'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/auth-context'
import type { UserRole } from '@/types'

export const RequireAuth = ({
  children,
  roles,
}: {
  children: React.ReactNode
  roles?: UserRole[]
}) => {
  const { user, profile, loading, configured } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (loading) return
    if (!configured) return
    if (!user) {
      router.replace('/login')
      return
    }
    if (roles && profile && !roles.includes(profile.role)) {
      router.replace('/dashboard')
    }
  }, [configured, loading, profile, roles, router, user])

  if (!configured) {
    return (
      <div className="mx-auto max-w-lg rounded-xl border border-amber-200 bg-amber-50 p-6 text-amber-900">
        <h2 className="text-lg font-semibold">Firebase is not configured</h2>
        <p className="mt-2 text-sm">
          Copy <code>.env.example</code> to <code>.env.local</code> and add your Firebase
          project keys to continue.
        </p>
      </div>
    )
  }

  if (loading || !user || !profile) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-campus-muted">
        Loading...
      </div>
    )
  }

  if (roles && !roles.includes(profile.role)) {
    return null
  }

  return <>{children}</>
}
