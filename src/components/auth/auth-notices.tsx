export function FirebaseNotice() {
  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      <p className="font-semibold">Firebase is not connected yet</p>
      <p className="mt-1 text-amber-800">
        Open <code>.env.local</code>, paste your Firebase web config into the{' '}
        <code>NEXT_PUBLIC_FIREBASE_*</code> fields, then restart <code>npm run dev</code>.
      </p>
    </div>
  )
}

type FormErrorProps = {
  title?: string
  message: string
  onDismiss?: () => void
}

export function FormError({ title, message, onDismiss }: FormErrorProps) {
  return (
    <div
      role="alert"
      aria-live="assertive"
      className="form-error relative flex items-start gap-3 overflow-hidden rounded-xl border border-red-200 bg-red-50 py-3.5 pl-5 pr-3 shadow-sm"
    >
      <span aria-hidden className="absolute inset-y-0 left-0 w-1 bg-red-500" />

      <span
        aria-hidden
        className="form-error-icon relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-700"
      >
        <span className="absolute inset-0 rounded-full ring-2 ring-red-200" />
        <svg viewBox="0 0 24 24" fill="none" className="h-4.5 w-4.5">
          <path
            d="M12 8v5m0 3.5h.01M10.3 3.9 2.6 17.5A2 2 0 0 0 4.3 20.5h15.4a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>

      <div className="min-w-0 flex-1 pt-0.5">
        {title ? <p className="text-sm font-semibold text-red-800">{title}</p> : null}
        <p className={title ? 'mt-0.5 text-sm text-red-700' : 'text-sm text-red-700'}>
          {message}
        </p>
      </div>

      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss error"
          className="-m-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-red-700 opacity-70 transition hover:bg-red-100 hover:opacity-100"
        >
          <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
            <path
              d="M6 6l12 12M18 6 6 18"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </button>
      ) : null}
    </div>
  )
}
