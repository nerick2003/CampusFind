'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/auth-context'
import { listClaimsForUser } from '@/lib/services/claims'
import { STATUS_LABELS, formatDate } from '@/lib/utils'
import type { Claim } from '@/types'
import { Badge } from '@/components/ui/badge'
import { PageHeader } from '@/components/ui/page-header'
import { Surface } from '@/components/ui/surface'
import { EmptyState } from '@/components/ui/empty-state'
import { LinkButton } from '@/components/ui/button'

export default function ClaimsPage() {
  const { profile } = useAuth()
  const [claims, setClaims] = useState<Claim[]>([])
  const [error, setError] = useState('')
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    if (!profile) return
    const load = async () => {
      try {
        setClaims(await listClaimsForUser(profile.uid))
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load claims')
      } finally {
        setLoaded(true)
      }
    }
    void load()
  }, [profile])

  return (
    <div className="page-stack">
      <PageHeader
        title="My claims"
        description="Track ownership verification status for items you claimed."
      />

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      {loaded && claims.length === 0 ? (
        <EmptyState
          title="No claims yet"
          description="You have not submitted any claims."
          action={<LinkButton href="/search">Browse listings</LinkButton>}
        />
      ) : (
        <Surface className="overflow-hidden p-0 sm:p-0">
          <ul className="divide-y divide-campus-border">
            {claims.map((claim) => (
              <li key={claim.id} className="px-4 py-4 sm:px-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link
                    href={`/items/${claim.itemId}`}
                    className="font-semibold text-campus-teal hover:underline"
                  >
                    Item {claim.itemId.slice(0, 8)}…
                  </Link>
                  <Badge
                    tone={
                      claim.status === 'approved'
                        ? 'green'
                        : claim.status === 'rejected'
                          ? 'red'
                          : 'amber'
                    }
                  >
                    {STATUS_LABELS[claim.status]}
                  </Badge>
                </div>
                <p className="mt-2 text-sm text-campus-muted">{claim.verificationAnswers}</p>
                {claim.adminNotes ? (
                  <p className="mt-2 text-sm text-campus-ink">
                    Admin notes: {claim.adminNotes}
                  </p>
                ) : null}
                <p className="mt-2 text-xs text-campus-muted">{formatDate(claim.createdAt)}</p>
              </li>
            ))}
          </ul>
        </Surface>
      )}
    </div>
  )
}
