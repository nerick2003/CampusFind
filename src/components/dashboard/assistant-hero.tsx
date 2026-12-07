'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRightIcon, ImageIcon, SendIcon, SparklesIcon } from '@/components/ui/icons'

const PROMPTS = [
  'I lost my wallet in the library',
  'I found a phone, what do I do?',
  'How does claiming work?',
]

/**
 * Featured AI assistant card for the dashboard. Questions typed here open the
 * full chat page, which sends them automatically (see `?q=` in chat/page.tsx).
 */
export function AssistantHero({ firstName }: { firstName?: string }) {
  const router = useRouter()
  const [input, setInput] = useState('')

  const ask = (text: string) => {
    const q = text.trim()
    router.push(q ? `/chat?q=${encodeURIComponent(q)}` : '/chat')
  }

  return (
    <section
      aria-labelledby="assistant-hero-title"
      className="relative overflow-hidden rounded-2xl bg-linear-to-br from-[#0e6f68] via-[#0c625b] to-[#083f3a] p-5 text-white shadow-md sm:p-7"
    >
      {/* Decorative glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/10 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-emerald-300/10 blur-3xl"
      />

      <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:gap-10">
        <div className="lg:max-w-sm">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] ring-1 ring-white/20">
            <SparklesIcon className="h-3.5 w-3.5" />
            AI assistant
          </span>
          <h2
            id="assistant-hero-title"
            className="mt-3 font-display text-2xl font-semibold tracking-tight sm:text-[1.75rem]"
          >
            {firstName ? `How can I help, ${firstName}?` : 'How can I help you today?'}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-white/80">
            Describe what you lost or found, share a photo, or ask how claiming works. The
            assistant guides you to the right next step.
          </p>
        </div>

        <div className="min-w-0 flex-1">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              ask(input)
            }}
            className="flex items-center gap-2 rounded-2xl bg-white p-1.5 pl-4 shadow-lg ring-1 ring-black/5 focus-within:ring-2 focus-within:ring-white/70"
          >
            <SparklesIcon className="h-5 w-5 shrink-0 text-[#0e6f68]" aria-hidden />
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask the campus assistant anything..."
              aria-label="Ask the campus assistant"
              className="min-w-0 flex-1 bg-transparent py-2 text-base text-[#0f1f1c] outline-none placeholder:text-[#556661] sm:text-sm"
            />
            <button
              type="submit"
              className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-[#0e6f68] px-4 text-sm font-semibold text-white transition hover:bg-[#0b574f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e6f68]"
            >
              <span className="hidden sm:inline">Ask</span>
              <SendIcon className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => ask(prompt)}
                className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-white ring-1 ring-white/20 transition hover:bg-white/20"
              >
                {prompt}
              </button>
            ))}
            <Link
              href="/chat"
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-white/90 transition hover:text-white"
            >
              <ImageIcon className="h-3.5 w-3.5" />
              Identify an item from a photo
              <ArrowRightIcon className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
