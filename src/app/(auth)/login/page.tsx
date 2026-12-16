'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { loginSchema } from '@/lib/schemas'
import { useAuth } from '@/contexts/auth-context'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { PasswordInput } from '@/components/auth/password-input'
import { FirebaseNotice, FormError } from '@/components/auth/auth-notices'
import { describeAuthError, type AuthErrorInfo } from '@/lib/auth-errors'

export default function LoginPage() {
  const { login, configured } = useAuth()
  const router = useRouter()
  const [error, setError] = useState<(AuthErrorInfo & { id: number }) | null>(null)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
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
      setError({ ...describeAuthError(err, 'Sign-in failed'), id: Date.now() })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <h1 className="font-display text-3xl font-semibold tracking-tight text-campus-ink">
        Welcome back
      </h1>
      <p className="mt-2 text-sm text-campus-muted sm:text-base">
        Sign in to check your reports, matches, and claims.
      </p>

      <div className="mt-8 space-y-6">
        {!configured ? <FirebaseNotice /> : null}

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
          <Input
            name="email"
            type="text"
            label="Email or username"
            required
            autoComplete="username"
            placeholder="you@campus.edu"
            className="transition focus:border-campus-teal"
          />
          <PasswordInput
            name="password"
            label="Password"
            required
            autoComplete="current-password"
            placeholder="Enter your password"
          />

          {error ? (
            <FormError
              key={error.id}
              title={error.title}
              message={error.message}
              onDismiss={() => setError(null)}
            />
          ) : null}

          <Button
            type="submit"
            disabled={loading || !configured}
            className="w-full shadow-sm"
          >
            {!configured ? 'Connect Firebase first' : loading ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>

        <div className="flex items-center gap-4 text-xs text-campus-muted">
          <span className="h-px flex-1 bg-campus-border" />
          New to CampusFind?
          <span className="h-px flex-1 bg-campus-border" />
        </div>

        <Link
          href="/register"
          className="flex min-h-11 w-full items-center justify-center rounded-lg border border-campus-border bg-campus-surface px-4 py-2.5 text-sm font-semibold text-campus-ink transition hover:bg-campus-mist"
        >
          Create an account
        </Link>
      </div>
    </div>
  )
}
