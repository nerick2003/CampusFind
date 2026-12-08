import Link from 'next/link'
import { LinkButton } from '@/components/ui/button'
import {
  ArrowRightIcon,
  BellIcon,
  ChatIcon,
  MapPinIcon,
  PackageIcon,
  SearchIcon,
  ShieldCheckIcon,
  SparklesIcon,
} from '@/components/ui/icons'

const features = [
  {
    icon: PackageIcon,
    title: 'Structured reports',
    description:
      'Log lost or found items with photos, category, color, identifying marks, and the exact campus location.',
  },
  {
    icon: SparklesIcon,
    title: 'Smart matching',
    description:
      'Rule-based scoring and AI suggestions pair lost reports with found items, with a clear rationale for every match.',
  },
  {
    icon: ShieldCheckIcon,
    title: 'Ownership verification',
    description:
      'Claimants answer verification questions and staff review each claim before anything is released.',
  },
  {
    icon: SearchIcon,
    title: 'Fast search',
    description:
      'Filter by category, type, and status to find what was turned in without walking to the office.',
  },
  {
    icon: BellIcon,
    title: 'Real-time alerts',
    description:
      'Get notified the moment a potential match appears or your claim status changes.',
  },
  {
    icon: ChatIcon,
    title: 'AI campus assistant',
    description:
      'Ask where to look, how claims work, or what to do next and get answers any time of day.',
  },
] as const

const steps = [
  {
    title: 'Report',
    description:
      'Submit a lost or found item in under a minute, with a photo and where it was last seen.',
  },
  {
    title: 'Match',
    description:
      'CampusFind compares new reports against existing ones and surfaces likely pairings.',
  },
  {
    title: 'Verify & return',
    description:
      'The owner proves it is theirs, an admin approves the claim, and the item goes home.',
  },
] as const

const audiences = [
  {
    label: 'Students & staff',
    title: 'Get your things back sooner',
    points: [
      'Report from your phone in seconds',
      'Automatic alerts when a match is found',
      'Track every claim from one dashboard',
    ],
  },
  {
    label: 'Lost-and-found office',
    title: 'Run the desk without the paperwork',
    points: [
      'One queue for reports, matches, and claims',
      'Verification answers ready before handover',
      'Analytics on volume, categories, and return rate',
    ],
  },
] as const

function LogoMark({ className = '' }: { className?: string }) {
  return (
    <span
      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg bg-campus-teal text-white ${className}`}
    >
      <MapPinIcon className="h-4.5 w-4.5" />
    </span>
  )
}

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="currentColor"
      aria-hidden
      className="mt-0.5 h-5 w-5 flex-none text-campus-teal"
    >
      <path
        fillRule="evenodd"
        d="M16.7 5.3a1 1 0 0 1 0 1.4l-8 8a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L8 12.6l7.3-7.3a1 1 0 0 1 1.4 0Z"
        clipRule="evenodd"
      />
    </svg>
  )
}

const sampleTags = [
  {
    code: 'CF-0412',
    item: 'Black backpack',
    place: 'Library, 2F',
    status: 'returned',
    tilt: -6,
  },
  {
    code: 'CF-0417',
    item: 'Student ID card',
    place: 'Cafeteria',
    status: 'waiting',
    tilt: 4,
  },
  {
    code: 'CF-0421',
    item: 'AirPods case',
    place: 'Gym lockers',
    status: 'returned',
    tilt: -3,
  },
  {
    code: 'CF-0428',
    item: 'House keys',
    place: 'Parking lot B',
    status: 'waiting',
    tilt: 5,
  },
  {
    code: 'CF-0433',
    item: 'Blue umbrella',
    place: 'Room 204',
    status: 'returned',
    tilt: -5,
  },
] as const

function TagLine() {
  return (
    <div
      className="relative mx-auto mt-16 max-w-6xl overflow-hidden px-6 pb-16 sm:mt-20 sm:pb-24"
      aria-hidden
    >
      <div className="absolute inset-x-0 top-0 h-px bg-campus-border" />
      <div className="flex justify-center gap-5 sm:gap-8">
        {sampleTags.map((tag, index) => (
          <div
            key={tag.code}
            className={`tag-sway flex-none origin-top flex-col items-center ${
              index > 2 ? 'hidden md:flex' : index > 1 ? 'hidden sm:flex' : 'flex'
            }`}
            style={
              {
                '--tilt': `${tag.tilt}deg`,
                animationDelay: `${index * -1.3}s`,
              } as React.CSSProperties
            }
          >
            <span className="h-8 w-px bg-campus-muted/60" />
            <div className="drop-shadow-[0_8px_16px_rgba(15,31,28,0.12)]">
              <div className="w-40 bg-campus-surface px-4 pb-5 pt-7 text-left [clip-path:polygon(22%_0,78%_0,100%_14%,100%_100%,0_100%,0_14%)] sm:w-44">
                <span className="mx-auto -mt-3 mb-3 block h-3 w-3 rounded-full border-2 border-campus-border bg-campus-canvas" />
                <p className="font-mono text-[10px] font-semibold tracking-widest text-campus-muted">
                  FOUND · {tag.code}
                </p>
                <p className="mt-2 font-display text-lg font-semibold leading-tight text-campus-ink">
                  {tag.item}
                </p>
                <p className="mt-1 flex items-center gap-1 text-xs text-campus-muted">
                  <MapPinIcon className="h-3.5 w-3.5" />
                  {tag.place}
                </p>
                <span
                  className={`mt-4 inline-block -rotate-6 rounded border-2 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest ${
                    tag.status === 'returned'
                      ? 'border-emerald-700/70 text-emerald-700'
                      : 'border-amber-700/70 text-amber-700'
                  }`}
                >
                  {tag.status === 'returned' ? 'Returned' : 'Awaiting owner'}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function HomePage() {
  return (
    <div className="min-h-screen">
      {/* Navigation */}
      <header className="sticky top-0 z-40 border-b border-campus-border/70 bg-campus-canvas/80 backdrop-blur-md">
        <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <LogoMark />
            <span className="font-display text-lg font-semibold tracking-tight text-campus-ink">
              CampusFind
            </span>
          </Link>
          <div className="hidden items-center gap-8 text-sm font-medium text-campus-muted md:flex">
            <a href="#features" className="transition hover:text-campus-ink">
              Features
            </a>
            <a href="#how-it-works" className="transition hover:text-campus-ink">
              How it works
            </a>
            <a href="#who-its-for" className="transition hover:text-campus-ink">
              Who it&apos;s for
            </a>
          </div>
          <div className="flex items-center gap-2">
            <LinkButton href="/login" variant="ghost" className="hidden sm:inline-flex">
              Sign in
            </LinkButton>
            <LinkButton href="/register">Get started</LinkButton>
          </div>
        </nav>
      </header>

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="relative mx-auto max-w-4xl px-6 pt-16 text-center sm:pt-24">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-campus-teal">
              Campus lost &amp; found
            </p>
            <h1 className="mt-5 font-display text-5xl font-semibold leading-[1.02] tracking-tight text-campus-ink sm:text-6xl lg:text-7xl">
              Lost it?
              <br />
              <em className="font-medium text-campus-teal">Someone</em> probably found it.
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-campus-muted">
              CampusFind connects the people who lose things with the people who find
              them, and checks ownership before anything changes hands.
            </p>

            <div className="mx-auto mt-10 grid max-w-2xl gap-4 text-left sm:grid-cols-2">
              <Link
                href="/register"
                className="group flex items-center gap-4 rounded-2xl bg-campus-teal p-5 text-white shadow-lg shadow-campus-teal/20 transition hover:bg-campus-teal-dark"
              >
                <span className="inline-flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-white/15">
                  <SearchIcon className="h-5 w-5" />
                </span>
                <span className="flex-1">
                  <span className="block font-semibold">I lost something</span>
                  <span className="mt-0.5 block text-sm text-white/75">
                    Report it and get alerted when it turns up
                  </span>
                </span>
                <ArrowRightIcon className="h-5 w-5 flex-none transition group-hover:translate-x-1" />
              </Link>
              <Link
                href="/register"
                className="group flex items-center gap-4 rounded-2xl border border-campus-border bg-campus-surface p-5 text-campus-ink transition hover:border-campus-teal"
              >
                <span className="inline-flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-campus-sky text-campus-teal">
                  <PackageIcon className="h-5 w-5" />
                </span>
                <span className="flex-1">
                  <span className="block font-semibold">I found something</span>
                  <span className="mt-0.5 block text-sm text-campus-muted">
                    Log it so the owner can claim it
                  </span>
                </span>
                <ArrowRightIcon className="h-5 w-5 flex-none text-campus-muted transition group-hover:translate-x-1 group-hover:text-campus-teal" />
              </Link>
            </div>
            <p className="mt-6 text-sm text-campus-muted">
              Already have an account?{' '}
              <Link
                href="/login"
                className="font-semibold text-campus-teal hover:underline"
              >
                Sign in
              </Link>
            </p>
          </div>

          <TagLine />
        </section>

        {/* Features */}
        <section
          id="features"
          className="scroll-mt-16 border-t border-campus-border bg-campus-surface"
        >
          <div className="mx-auto max-w-6xl px-6 py-20 sm:py-24">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold uppercase tracking-wider text-campus-teal">
                Features
              </p>
              <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-campus-ink sm:text-4xl">
                Everything the lost-and-found desk needs
              </h2>
              <p className="mt-4 text-base leading-relaxed text-campus-muted sm:text-lg">
                Replace logbooks, bulletin boards, and group chats with one system built
                for campus custody.
              </p>
            </div>
            <div className="mt-14 grid gap-px overflow-hidden rounded-2xl border border-campus-border bg-campus-border sm:grid-cols-2 lg:grid-cols-3">
              {features.map(({ icon: Icon, title, description }) => (
                <div
                  key={title}
                  className="group bg-campus-surface p-7 transition hover:bg-campus-canvas"
                >
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-campus-sky text-campus-teal transition group-hover:bg-campus-teal group-hover:text-white">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-5 text-base font-semibold text-campus-ink">
                    {title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-campus-muted">
                    {description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="scroll-mt-16 border-t border-campus-border">
          <div className="mx-auto max-w-6xl px-6 py-20 sm:py-24">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-sm font-semibold uppercase tracking-wider text-campus-teal">
                How it works
              </p>
              <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-campus-ink sm:text-4xl">
                From report to verified return
              </h2>
            </div>
            <div className="relative mt-16">
              <div
                className="absolute left-[16.66%] right-[16.66%] top-6 hidden h-px bg-gradient-to-r from-campus-teal/10 via-campus-teal/50 to-campus-teal/10 md:block"
                aria-hidden
              />
              <ol className="relative grid gap-12 md:grid-cols-3 md:gap-8">
                {steps.map((step, index) => (
                  <li key={step.title} className="relative text-center">
                    <span className="relative mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-campus-border bg-campus-surface font-display text-lg font-semibold text-campus-teal shadow-sm">
                      {index + 1}
                    </span>
                    <h3 className="mt-6 text-lg font-semibold text-campus-ink">
                      {step.title}
                    </h3>
                    <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-campus-muted">
                      {step.description}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* Audiences */}
        <section
          id="who-its-for"
          className="scroll-mt-16 border-t border-campus-border bg-campus-surface"
        >
          <div className="mx-auto max-w-6xl px-6 py-20 sm:py-24">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold uppercase tracking-wider text-campus-teal">
                Who it&apos;s for
              </p>
              <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-campus-ink sm:text-4xl">
                Built for both sides of the counter
              </h2>
            </div>
            <div className="mt-12 grid gap-6 lg:grid-cols-2">
              {audiences.map((audience) => (
                <div
                  key={audience.label}
                  className="rounded-2xl border border-campus-border bg-campus-canvas p-8"
                >
                  <p className="text-sm font-semibold text-campus-teal">
                    {audience.label}
                  </p>
                  <h3 className="mt-2 font-display text-2xl font-semibold tracking-tight text-campus-ink">
                    {audience.title}
                  </h3>
                  <ul className="mt-6 space-y-3">
                    {audience.points.map((point) => (
                      <li
                        key={point}
                        className="flex gap-3 text-sm text-campus-ink sm:text-base"
                      >
                        <CheckIcon />
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="border-t border-campus-border">
          <div className="mx-auto max-w-6xl px-6 py-20 sm:py-24">
            <div className="relative overflow-hidden rounded-3xl px-8 py-16 text-center sm:px-16">
              <div
                className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1607237138185-eedd9c632b0b?auto=format&fit=crop&w=1600&q=75')] bg-cover bg-[center_40%]"
                aria-hidden
              />
              <div
                className="absolute inset-0 bg-gradient-to-br from-[#0b574f]/92 via-[#0e6f68]/82 to-[#0f1f1c]/90"
                aria-hidden
              />
              <div className="relative">
                <h2 className="mx-auto max-w-2xl font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                  Help every lost item find its way home
                </h2>
                <p className="mx-auto mt-4 max-w-xl text-base text-white/80 sm:text-lg">
                  Create a free account with your campus email and file your first report
                  in under a minute.
                </p>
                <div className="mt-9 flex flex-wrap justify-center gap-3">
                  <LinkButton href="/register" variant="light" className="gap-2 px-5">
                    Create an account
                    <ArrowRightIcon className="h-4 w-4" />
                  </LinkButton>
                  <LinkButton href="/login" variant="outline" className="px-5">
                    Sign in
                  </LinkButton>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
