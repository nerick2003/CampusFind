'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { registerSchema } from '@/lib/schemas'
import { useAuth } from '@/contexts/auth-context'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { PasswordInput } from '@/components/auth/password-input'
import { FirebaseNotice, FormError } from '@/components/auth/auth-notices'
import { describeAuthError, type AuthErrorInfo } from '@/lib/auth-errors'
import { cn } from '@/lib/utils'

const roles = [
  { value: 'student', label: 'Student', description: 'Enrolled on campus' },
  {
    value: 'staff',
    label: 'Faculty / Staff',
    description: 'Teaching or employee',
  },
] as const

type Role = (typeof roles)[number]['value']

export default function RegisterPage() {
  const { register, configured } = useAuth()
  const router = useRouter()
  const [error, setError] = useState<(AuthErrorInfo & { id: number }) | null>(null)
  const [loading, setLoading] = useState(false)
  const [role, setRole] = useState<Role>('student')

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const form = new FormData(event.currentTarget)
      const parsed = registerSchema.parse({
        name: String(form.get('name') ?? ''),
        email: String(form.get('email') ?? ''),
        password: String(form.get('password') ?? ''),
        role: String(form.get('role') ?? 'student'),
      })
      await register(parsed.name, parsed.email, parsed.password, parsed.role)
      router.push('/dashboard')
    } catch (err) {
      setError({ ...describeAuthError(err, 'Registration failed'), id: Date.now() })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <h1 className="font-display text-3xl font-semibold tracking-tight text-campus-ink">
        Create your account
      </h1>
      <p className="mt-2 text-sm text-campus-muted sm:text-base">
        Report lost items, claim found ones, and get notified about matches.
      </p>

      <div className="mt-8 space-y-6">
        {!configured ? <FirebaseNotice /> : null}

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
          <fieldset>
            <legend className="text-sm font-medium text-campus-ink">I am a</legend>
            <div className="mt-1.5 grid grid-cols-2 gap-3">
              {roles.map((option) => {
                const selected = role === option.value
                return (
                  <label
                    key={option.value}
                    className={cn(
                      'cursor-pointer rounded-lg border px-4 py-3 transition has-focus-visible:ring-2 has-focus-visible:ring-campus-teal',
                      selected
                        ? 'border-campus-teal bg-campus-sky'
                        : 'border-campus-border bg-campus-surface hover:bg-campus-mist',
                    )}
                  >
                    <input
                      type="radio"
                      name="role"
                      value={option.value}
                      checked={selected}
                      onChange={() => setRole(option.value)}
                      className="sr-only"
                    />
                    <span
                      className={cn(
                        'block text-sm font-semibold',
                        selected ? 'text-campus-teal' : 'text-campus-ink',
                      )}
                    >
                      {option.label}
                    </span>
                    <span className="mt-0.5 block text-xs text-campus-muted">
                      {option.description}
                    </span>
                  </label>
                )
              })}
            </div>
          </fieldset>

          <Input
            name="name"
            label="Full name"
            required
            autoComplete="name"
            placeholder="Juan Dela Cruz"
            className="transition focus:border-campus-teal"
          />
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
            minLength={6}
            autoComplete="new-password"
            placeholder="Create a password"
            hint="At least 6 characters."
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
            {!configured
              ? 'Connect Firebase first'
              : loading
                ? 'Creating account…'
                : 'Create account'}
          </Button>
        </form>

        <p className="text-center text-sm text-campus-muted">
          Already have an account?{' '}
          <Link
            href="/login"
            className="font-semibold text-campus-teal transition hover:text-campus-teal-dark"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
