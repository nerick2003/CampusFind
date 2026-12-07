'use client'

import { useState, type InputHTMLAttributes } from 'react'

type PasswordInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  label: string
  hint?: string
}

export function PasswordInput({ label, hint, id, ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(false)
  const inputId = id ?? props.name

  return (
    <div className="space-y-1.5">
      <label htmlFor={inputId} className="text-sm font-medium text-campus-ink">
        {label}
      </label>
      <div className="relative">
        <input
          id={inputId}
          type={visible ? 'text' : 'password'}
          className="w-full rounded-lg border border-campus-border bg-campus-surface py-2.5 pl-3 pr-16 text-base text-campus-ink outline-none ring-campus-teal transition focus:border-campus-teal focus:ring-2"
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          className="absolute inset-y-0 right-0 px-3 text-xs font-semibold text-campus-muted transition hover:text-campus-teal"
        >
          {visible ? 'Hide' : 'Show'}
        </button>
      </div>
      {hint ? <p className="text-xs text-campus-muted">{hint}</p> : null}
    </div>
  )
}
