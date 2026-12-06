'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { loginSchema } from '@/lib/schemas'
import { useAuth } from '@/contexts/auth-context'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/ui/page-header'
import { Surface } from '@/components/ui/surface'

export default function LoginPage() {
  const { login, configured } = useAuth()
  const router = useRouter()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const form = new FormData(event.currentTarget)
      const parsed = loginSchema.parse({
        email: String(form.get('email') ?? ''),
        password: String(form.get('password') ?? ''),
      })
      await login(parsed.email, parsed.password)
      router.push('/dashboard')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page-stack">
      <PageHeader
        title="Sign in"
        description="Access lost-and-found reports, claims, and the campus assistant."
      />

      {!configured ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          Firebase is not connected yet. Open <code>.env.local</code>, paste your
          Firebase web config values into the <code>NEXT_PUBLIC_FIREBASE_*</code> fields,
          then restart <code>npm run dev</code>.
        </p>
      ) : (
        <p className="rounded-lg border border-campus-border bg-campus-mist p-3 text-xs text-campus-muted">
          Admin: username <code className="font-semibold text-campus-ink">nerick69</code> ·
          password <code className="font-semibold text-campus-ink">nerick123</code>
        </p>
      )}

      <Surface as="form" onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <Input
          name="email"
          type="text"
          label="Email or username"
          required
          autoComplete="username"
          placeholder="nerick69"
          defaultValue="nerick69"
        />
        <Input
          name="password"
          type="password"
          label="Password"
          required
          autoComplete="current-password"
          defaultValue="nerick123"
        />
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <Button type="submit" disabled={loading || !configured} className="w-full">
          {!configured
            ? 'Connect Firebase first'
            : loading
              ? 'Signing in...'
              : 'Sign in'}
        </Button>
      </Surface>

      <p className="text-sm text-campus-muted">
        No account?{' '}
        <Link href="/register" className="font-semibold text-campus-teal">
          Register
        </Link>
      </p>
    </div>
  )
}
