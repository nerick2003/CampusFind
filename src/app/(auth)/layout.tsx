import Link from 'next/link'

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <div className="relative min-h-screen overflow-x-hidden">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_15%_-10%,rgba(14,111,104,0.12),transparent_55%),radial-gradient(ellipse_50%_40%_at_100%_0%,rgba(14,111,104,0.08),transparent_50%)]"
        aria-hidden
      />
      <div className="relative mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-12">
        <Link
          href="/"
          className="font-display text-3xl font-bold tracking-tight text-campus-teal"
        >
          CampusFind
        </Link>
        <div className="mt-8">{children}</div>
      </div>
    </div>
  )
}
