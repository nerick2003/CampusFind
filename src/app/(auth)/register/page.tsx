'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { registerSchema } from '@/lib/schemas'
import { useAuth } from '@/contexts/auth-context'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/ui/page-header'
import { Surface } from '@/components/ui/surface'

export default function RegisterPage() {
  const { register, configured } = useAuth()
  const router = useRouter()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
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
      setError(err instanceof Error ? err.message : 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page-stack">
      <PageHeader
        title="Create account"
        description="Students and staff can report items and submit claims."
      />

      {!configured ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          Firebase is not connected yet. Open <code>.env.local</code>, paste your
          Firebase web config values into the <code>NEXT_PUBLIC_FIREBASE_*</code> fields,
          then restart <code>npm run dev</code>.
        </p>
      ) : null}

      <Surface as="form" onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <Input name="name" label="Full name" required autoComplete="name" defaultValue="Nerick" />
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
          minLength={6}
          autoComplete="new-password"
          defaultValue="nerick123"
        />
        <Select
          name="role"
          label="I am a"
          options={[
            { value: 'student', label: 'Student' },
            { value: 'staff', label: 'Faculty / Staff' },
          ]}
        />
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <Button type="submit" disabled={loading || !configured} className="w-full">
          {!configured
            ? 'Connect Firebase first'
            : loading
              ? 'Creating account...'
              : 'Register'}
        </Button>
      </Surface>

      <p className="text-sm text-campus-muted">
        Already registered?{' '}
        <Link href="/login" className="font-semibold text-campus-teal">
          Sign in
        </Link>
      </p>
    </div>
  )
}
