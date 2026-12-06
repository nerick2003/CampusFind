'use client'

import { useEffect, useState } from 'react'
import { FirebaseError } from 'firebase/app'
import { ZodError } from 'zod'
import { useAuth } from '@/contexts/auth-context'
import { passwordChangeSchema, profileUpdateSchema } from '@/lib/schemas'
import { formatDate } from '@/lib/utils'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/ui/page-header'
import { Surface } from '@/components/ui/surface'

type FieldErrors = Record<string, string>

const AUTH_DOMAIN_SUFFIX = '@campusfind.app'

const fieldErrorsFrom = (err: ZodError): FieldErrors => {
  const result: FieldErrors = {}
  for (const issue of err.issues) {
    const key = String(issue.path[0] ?? 'form')
    if (!result[key]) result[key] = issue.message
  }
  return result
}

const friendlyAuthError = (err: unknown) => {
  if (err instanceof FirebaseError) {
    switch (err.code) {
      case 'auth/wrong-password':
      case 'auth/invalid-credential':
        return 'Your current password is incorrect.'
      case 'auth/too-many-requests':
        return 'Too many attempts. Please wait a moment and try again.'
      case 'auth/weak-password':
        return 'That password is too weak. Use at least 6 characters.'
      case 'auth/requires-recent-login':
        return 'Please sign out and sign back in, then try again.'
      case 'permission-denied':
        return 'You do not have permission to make this change.'
      default:
        return err.message
    }
  }
  return err instanceof Error ? err.message : 'Something went wrong'
}

const Status = ({ error, success }: { error?: string; success?: string }) => {
  if (error) {
    return (
      <p role="alert" className="text-sm text-red-600">
        {error}
      </p>
    )
  }
  if (success) {
    return (
      <p role="status" className="text-sm text-campus-teal-dark">
        {success}
      </p>
    )
  }
  return null
}

const SectionHeading = ({ title, description }: { title: string; description: string }) => (
  <div>
    <h2 className="font-display text-xl font-semibold tracking-tight text-campus-ink">
      {title}
    </h2>
    <p className="mt-1 text-sm text-campus-muted">{description}</p>
  </div>
)

export default function SettingsPage() {
  const { profile, user, updateName, changePassword } = useAuth()

  const [name, setName] = useState(profile?.name ?? '')
  const [nameErrors, setNameErrors] = useState<FieldErrors>({})
  const [nameSuccess, setNameSuccess] = useState('')
  const [savingName, setSavingName] = useState(false)

  const [passwordErrors, setPasswordErrors] = useState<FieldErrors>({})
  const [passwordSuccess, setPasswordSuccess] = useState('')
  const [savingPassword, setSavingPassword] = useState(false)

  useEffect(() => {
    if (profile?.name) setName(profile.name)
  }, [profile?.name])

  const loginId = profile?.email ?? user?.email ?? ''
  const isUsernameLogin = loginId.endsWith(AUTH_DOMAIN_SUFFIX)
  const displayLoginId = isUsernameLogin
    ? loginId.slice(0, -AUTH_DOMAIN_SUFFIX.length)
    : loginId

  const nameUnchanged = name.trim() === (profile?.name ?? '').trim()

  const handleNameSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setNameErrors({})
    setNameSuccess('')
    setSavingName(true)
    try {
      const parsed = profileUpdateSchema.parse({ name })
      await updateName(parsed.name)
      setNameSuccess('Your name has been updated.')
    } catch (err) {
      setNameErrors(
        err instanceof ZodError ? fieldErrorsFrom(err) : { form: friendlyAuthError(err) }
      )
    } finally {
      setSavingName(false)
    }
  }

  const handlePasswordSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formEl = event.currentTarget
    setPasswordErrors({})
    setPasswordSuccess('')
    setSavingPassword(true)
    try {
      const form = new FormData(formEl)
      const parsed = passwordChangeSchema.parse({
        currentPassword: String(form.get('currentPassword') ?? ''),
        newPassword: String(form.get('newPassword') ?? ''),
        confirmPassword: String(form.get('confirmPassword') ?? ''),
      })
      await changePassword(parsed.currentPassword, parsed.newPassword)
      formEl.reset()
      setPasswordSuccess('Your password has been changed.')
    } catch (err) {
      setPasswordErrors(
        err instanceof ZodError ? fieldErrorsFrom(err) : { form: friendlyAuthError(err) }
      )
    } finally {
      setSavingPassword(false)
    }
  }

  return (
    <div className="page-stack">
      <PageHeader
        title="Account settings"
        description="Update how your name appears and keep your sign-in credentials secure."
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Surface as="form" onSubmit={(e) => void handleNameSubmit(e)} className="space-y-4">
            <SectionHeading
              title="Profile"
              description="This name is shown on your reports, claims, and in the header."
            />
            <Input
              name="name"
              label="Full name"
              autoComplete="name"
              required
              maxLength={80}
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                setNameSuccess('')
              }}
              error={nameErrors.name}
            />
            <Status error={nameErrors.form} success={nameSuccess} />
            <Button type="submit" disabled={savingName || nameUnchanged || !profile}>
              {savingName ? 'Saving...' : 'Save name'}
            </Button>
          </Surface>

          <Surface className="space-y-4">
            <SectionHeading
              title="Account details"
              description="These details are managed by CampusFind and can't be changed here."
            />
            <dl className="grid gap-3 text-sm sm:grid-cols-[auto_1fr] sm:gap-x-6">
              <dt className="text-campus-muted">{isUsernameLogin ? 'Username' : 'Email'}</dt>
              <dd className="break-all font-medium text-campus-ink">{displayLoginId || '—'}</dd>
              <dt className="text-campus-muted">Role</dt>
              <dd className="font-medium capitalize text-campus-ink">
                {profile?.role ?? 'member'}
              </dd>
              <dt className="text-campus-muted">Member since</dt>
              <dd className="font-medium text-campus-ink">
                {profile?.createdAt ? formatDate(profile.createdAt) : '—'}
              </dd>
            </dl>
            <p className="text-xs text-campus-muted">
              Need to change your username or role? Contact a CampusFind administrator.
            </p>
          </Surface>
        </div>

        <Surface
          as="form"
          onSubmit={(e) => void handlePasswordSubmit(e)}
          className="h-fit space-y-4"
        >
          <SectionHeading
            title="Password"
            description="Enter your current password to confirm it's you, then choose a new one."
          />
          <Input
            name="currentPassword"
            type="password"
            label="Current password"
            autoComplete="current-password"
            required
            error={passwordErrors.currentPassword}
          />
          <Input
            name="newPassword"
            type="password"
            label="New password"
            autoComplete="new-password"
            required
            minLength={6}
            error={passwordErrors.newPassword}
          />
          <Input
            name="confirmPassword"
            type="password"
            label="Confirm new password"
            autoComplete="new-password"
            required
            minLength={6}
            error={passwordErrors.confirmPassword}
          />
          <Status error={passwordErrors.form} success={passwordSuccess} />
          <Button type="submit" disabled={savingPassword || !user}>
            {savingPassword ? 'Updating...' : 'Change password'}
          </Button>
        </Surface>
      </div>
    </div>
  )
}
