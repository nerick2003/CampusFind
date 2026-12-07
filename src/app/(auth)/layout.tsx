import Link from 'next/link'
import {
  MapPinIcon,
  ShieldCheckIcon,
  SparklesIcon,
  BellIcon,
} from '@/components/ui/icons'

const highlights = [
  {
    icon: SparklesIcon,
    title: 'Automatic matching',
    description: 'Lost and found reports are paired for you.',
  },
  {
    icon: ShieldCheckIcon,
    title: 'Verified handovers',
    description: 'Every claim is reviewed before release.',
  },
  {
    icon: BellIcon,
    title: 'Instant alerts',
    description: 'Know the moment your item turns up.',
  },
] as const

function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5">
      <span
        className={`inline-flex h-9 w-9 items-center justify-center rounded-lg ${
          light
            ? 'bg-white/15 text-white ring-1 ring-white/25'
            : 'bg-campus-teal text-white'
        }`}
      >
        <MapPinIcon className="h-5 w-5" />
      </span>
      <span
        className={`font-display text-xl font-semibold tracking-tight ${
          light ? 'text-white' : 'text-campus-ink'
        }`}
      >
        CampusFind
      </span>
    </Link>
  )
}

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div
          className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1400&q=70')] bg-cover bg-center"
          aria-hidden
        />
        <div
          className="absolute inset-0 bg-linear-to-br from-[#0b574f]/95 via-[#0e6f68]/90 to-[#0f1f1c]/95"
          aria-hidden
        />
        <div className="relative">
          <Logo light />
        </div>

        <div className="relative max-w-md">
          <h2 className="font-display text-4xl font-semibold leading-tight tracking-tight text-white">
            Every lost item deserves a way home.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-white/75">
            Report, match, and verify lost belongings across campus, all in one place.
          </p>
          <ul className="mt-10 space-y-5">
            {highlights.map(({ icon: Icon, title, description }) => (
              <li key={title} className="flex gap-4">
                <span className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-white/10 text-white ring-1 ring-white/20">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">{title}</p>
                  <p className="mt-0.5 text-sm text-white/70">{description}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-white/60">
          &copy; {new Date().getFullYear()} CampusFind
        </p>
      </aside>

      {/* Form panel */}
      <main className="relative flex flex-col px-6 py-8 sm:px-10">
        <div className="flex items-center justify-between">
          <div className="lg:invisible">
            <Logo />
          </div>
          <Link
            href="/"
            className="text-sm font-medium text-campus-muted transition hover:text-campus-ink"
          >
            &larr; Back to home
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </main>
    </div>
  )
}
