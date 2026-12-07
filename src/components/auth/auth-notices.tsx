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

export function FormError({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      {message}
    </div>
  )
}
