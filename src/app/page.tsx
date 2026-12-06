import { LinkButton } from '@/components/ui/button'

const steps = [
  {
    title: 'Report',
    description: 'Log a lost or found item with photos and campus location details.',
  },
  {
    title: 'Match',
    description: 'Rule-based and AI suggestions surface likely pairings quickly.',
  },
  {
    title: 'Verify',
    description: 'Ownership checks and admin review before an item is released.',
  },
] as const

export default function HomePage() {
  return (
    <div className="min-h-screen">
      <section className="relative min-h-[100svh] overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 bg-[url('https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1920&q=80')] bg-cover bg-center"
          aria-hidden
        />
        <div className="absolute inset-0 bg-gradient-to-r from-campus-ink/88 via-campus-ink/72 to-campus-teal/45" />
        <div className="relative mx-auto flex min-h-[100svh] max-w-5xl flex-col justify-end px-6 pb-20 pt-16 text-white">
          <p className="font-display text-5xl font-semibold tracking-tight sm:text-7xl">
            CampusFind
          </p>
          <h1 className="mt-5 max-w-xl text-2xl font-medium leading-snug sm:text-3xl">
            Report, match, and verify lost items before they leave campus custody.
          </h1>
          <p className="mt-4 max-w-lg text-base leading-relaxed text-white/80">
            A centralized lost-and-found platform with ownership verification and an AI
            campus assistant.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <LinkButton href="/register">Get started</LinkButton>
            <LinkButton href="/login" variant="outline">
              Sign in
            </LinkButton>
          </div>
        </div>
      </section>

      <section className="border-t border-campus-border bg-campus-canvas">
        <div className="mx-auto max-w-5xl px-6 py-16 sm:py-20">
          <h2 className="font-display text-2xl font-semibold tracking-tight text-campus-ink sm:text-3xl">
            How it works
          </h2>
          <p className="mt-2 max-w-xl text-sm text-campus-muted sm:text-base">
            Three clear steps from report to verified return.
          </p>
          <ol className="mt-10 grid gap-10 sm:grid-cols-3 sm:gap-8">
            {steps.map((step, index) => (
              <li key={step.title} className="relative">
                <span className="font-display text-sm font-semibold tracking-wide text-campus-teal">
                  0{index + 1}
                </span>
                <h3 className="mt-2 text-lg font-semibold text-campus-ink">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-campus-muted">
                  {step.description}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  )
}
