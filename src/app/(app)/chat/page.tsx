'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { campusAssistant, type AssistantLink } from '@/lib/ai/campus-assistant'
import { PageHeader } from '@/components/ui/page-header'
import { Surface } from '@/components/ui/surface'
import {
  ArrowRightIcon,
  PackageIcon,
  SearchIcon,
  SendIcon,
  ShieldCheckIcon,
  SparklesIcon,
  TagIcon,
} from '@/components/ui/icons'
import { cn } from '@/lib/utils'
import type { ChatMessage } from '@/types'

type DisplayMessage = ChatMessage & {
  links?: AssistantLink[]
}

const SUGGESTIONS = [
  'I lost my wallet in the library',
  'I found a phone, what do I do?',
  'How does claiming work?',
  'What should I put in verification details?',
]

const QUICK_ACTIONS = [
  { href: '/items/lost/new', label: 'Report a lost item', icon: TagIcon },
  { href: '/items/found/new', label: 'Report a found item', icon: PackageIcon },
  { href: '/search', label: 'Search listings', icon: SearchIcon },
  { href: '/claims', label: 'My claims', icon: ShieldCheckIcon },
]

const WORKFLOW = ['Report', 'Match', 'Claim', 'Verify ownership', 'Admin approval', 'Return']

const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })

const AssistantAvatar = ({ className }: { className?: string }) => (
  <span
    aria-hidden
    className={cn(
      'flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-campus-teal text-white shadow-sm',
      className
    )}
  >
    <SparklesIcon className="h-4 w-4" />
  </span>
)

export default function ChatPage() {
  const [messages, setMessages] = useState<DisplayMessage[]>([
    {
      role: 'assistant',
      content:
        'Hi! I am the CampusFind assistant. I can help you report lost or found items, explain claiming and verification, and suggest what to do next.',
      createdAt: new Date().toISOString(),
      links: [
        { href: '/items/lost/new', label: 'Report Lost' },
        { href: '/items/found/new', label: 'Report Found' },
        { href: '/search', label: 'Search listings' },
      ],
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLTextAreaElement | null>(null)

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }, [messages, loading])

  // Auto-grow the composer up to a few lines
  useEffect(() => {
    const el = inputRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`
  }, [input])

  const sendMessage = async (text: string) => {
    const userMessage = text.trim()
    if (!userMessage || loading) return
    setInput('')
    setMessages((prev) => [
      ...prev,
      { role: 'user', content: userMessage, createdAt: new Date().toISOString() },
    ])
    setLoading(true)

    // Brief delay so the reply feels conversational
    await new Promise((resolve) => setTimeout(resolve, 450))
    const result = campusAssistant(userMessage)
    setMessages((prev) => [
      ...prev,
      {
        role: 'assistant',
        content: result.reply,
        createdAt: new Date().toISOString(),
        links: result.links,
      },
    ])
    setLoading(false)
    inputRef.current?.focus()
  }

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    void sendMessage(input)
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      void sendMessage(input)
    }
  }

  const showSuggestions = messages.length === 1 && !loading

  return (
    <div className="mx-auto max-w-6xl page-stack">
      <PageHeader
        title="Campus assistant"
        description="Ask how to report items, claim found property, or prepare verification answers."
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        {/* Chat panel */}
        <Surface className="flex h-[calc(100dvh-15rem)] min-h-120 flex-col overflow-hidden p-0 sm:p-0">
          <div className="flex items-center gap-3 border-b border-campus-border bg-campus-mist/60 px-4 py-3 sm:px-5">
            <AssistantAvatar className="h-10 w-10" />
            <div className="min-w-0">
              <p className="font-semibold leading-tight text-campus-ink">CampusFind Assistant</p>
              <p className="flex items-center gap-1.5 text-xs text-campus-muted">
                <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden />
                Online · instant answers
              </p>
            </div>
          </div>

          <div
            ref={scrollRef}
            className="flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-6"
            aria-live="polite"
          >
            {messages.map((message, index) => {
              const isUser = message.role === 'user'
              return (
                <div
                  key={`${message.createdAt}-${index}`}
                  className={cn('flex items-end gap-2.5', isUser && 'flex-row-reverse')}
                >
                  {!isUser ? <AssistantAvatar /> : null}
                  <div
                    className={cn(
                      'flex max-w-[85%] flex-col gap-2 sm:max-w-[75%]',
                      isUser ? 'items-end' : 'items-start'
                    )}
                  >
                    <div
                      className={cn(
                        'whitespace-pre-line px-4 py-2.5 text-sm leading-relaxed shadow-sm',
                        isUser
                          ? 'rounded-2xl rounded-br-md bg-campus-teal text-white'
                          : 'rounded-2xl rounded-bl-md border border-campus-border bg-campus-surface text-campus-ink'
                      )}
                    >
                      {message.content}
                    </div>
                    {!isUser && message.links && message.links.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {message.links.map((link) => (
                          <Link
                            key={`${index}-${link.href}`}
                            href={link.href}
                            className="group inline-flex items-center gap-1 rounded-full border border-campus-border bg-campus-sky/60 px-3 py-1 text-xs font-medium text-campus-teal-dark transition hover:border-campus-teal hover:bg-campus-sky"
                          >
                            {link.label}
                            <ArrowRightIcon className="h-3 w-3 transition group-hover:translate-x-0.5" />
                          </Link>
                        ))}
                      </div>
                    ) : null}
                    <span className="px-1 text-[11px] text-campus-muted">
                      {formatTime(message.createdAt)}
                    </span>
                  </div>
                </div>
              )
            })}

            {loading ? (
              <div className="flex items-end gap-2.5">
                <AssistantAvatar />
                <div
                  className="flex items-center gap-1 rounded-2xl rounded-bl-md border border-campus-border bg-campus-surface px-4 py-3.5 shadow-sm"
                  role="status"
                  aria-label="Assistant is typing"
                >
                  {[0, 150, 300].map((delay) => (
                    <span
                      key={delay}
                      className="h-1.5 w-1.5 animate-bounce rounded-full bg-campus-muted"
                      style={{ animationDelay: `${delay}ms` }}
                    />
                  ))}
                </div>
              </div>
            ) : null}

            {showSuggestions ? (
              <div className="pt-2">
                <p className="mb-2 text-xs font-medium uppercase tracking-wide text-campus-muted">
                  Try asking
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {SUGGESTIONS.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => void sendMessage(suggestion)}
                      className="rounded-xl border border-campus-border bg-campus-surface px-3.5 py-2.5 text-left text-sm text-campus-ink transition hover:border-campus-teal hover:bg-campus-mist"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          <form
            onSubmit={handleSubmit}
            className="border-t border-campus-border bg-campus-surface p-3 sm:p-4"
          >
            <div className="flex items-end gap-2 rounded-2xl border border-campus-border bg-campus-canvas px-3 py-2 transition focus-within:border-campus-teal focus-within:ring-2 focus-within:ring-campus-teal/30">
              <textarea
                ref={inputRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about reporting, matching, or verification..."
                className="max-h-36 min-h-9 flex-1 resize-none bg-transparent py-1.5 text-base text-campus-ink outline-none placeholder:text-campus-muted sm:text-sm"
                aria-label="Chat message"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-campus-teal text-white transition hover:bg-campus-teal-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Send message"
              >
                <SendIcon className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1.5 hidden px-1 text-[11px] text-campus-muted sm:block">
              Press Enter to send · Shift + Enter for a new line
            </p>
          </form>
        </Surface>

        {/* Side panel */}
        <aside className="flex flex-col gap-4">
          <Surface>
            <h2 className="text-sm font-semibold text-campus-ink">Quick actions</h2>
            <ul className="mt-3 space-y-1">
              {QUICK_ACTIONS.map(({ href, label, icon: Icon }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="group flex items-center gap-3 rounded-lg px-2 py-2 text-sm text-campus-ink transition hover:bg-campus-mist"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-campus-sky text-campus-teal">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="flex-1">{label}</span>
                    <ArrowRightIcon className="h-4 w-4 text-campus-muted opacity-0 transition group-hover:opacity-100" />
                  </Link>
                </li>
              ))}
            </ul>
          </Surface>

          <Surface className="hidden lg:block">
            <h2 className="text-sm font-semibold text-campus-ink">How it works</h2>
            <ol className="relative mt-3 space-y-3 border-l border-campus-border pl-5">
              {WORKFLOW.map((step, i) => (
                <li key={step} className="relative text-sm text-campus-ink">
                  <span className="absolute left-[-1.85rem] flex h-5 w-5 items-center justify-center rounded-full border border-campus-border bg-campus-surface text-[10px] font-semibold text-campus-teal">
                    {i + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
          </Surface>
        </aside>
      </div>
    </div>
  )
}
