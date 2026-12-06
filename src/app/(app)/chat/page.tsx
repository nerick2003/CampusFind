'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { campusAssistant, type AssistantLink } from '@/lib/ai/campus-assistant'
import { Button, LinkButton } from '@/components/ui/button'
import { PageHeader } from '@/components/ui/page-header'
import { Surface } from '@/components/ui/surface'
import type { ChatMessage } from '@/types'

type DisplayMessage = ChatMessage & {
  links?: AssistantLink[]
}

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
  const bottomRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSend = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!input.trim() || loading) return
    const userMessage = input.trim()
    setInput('')
    setMessages((prev) => [
      ...prev,
      { role: 'user', content: userMessage, createdAt: new Date().toISOString() },
    ])
    setLoading(true)

    // Brief delay so the reply feels conversational
    await new Promise((resolve) => setTimeout(resolve, 280))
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
  }

  return (
    <div className="mx-auto max-w-3xl page-stack">
      <PageHeader
        title="Campus assistant"
        description="Ask how to report items, claim found property, or prepare verification answers."
        actions={
          <>
            <LinkButton href="/items/lost/new" variant="secondary" className="min-h-10">
              Report Lost
            </LinkButton>
            <LinkButton href="/items/found/new" variant="secondary" className="min-h-10">
              Report Found
            </LinkButton>
            <LinkButton href="/claims" variant="ghost" className="min-h-10">
              My Claims
            </LinkButton>
          </>
        }
      />

      <Surface className="flex h-[min(28rem,calc(100dvh-14rem))] min-h-80 flex-col overflow-hidden p-0 sm:p-0">
        <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
          {messages.map((message, index) => (
            <div
              key={`${message.createdAt}-${index}`}
              className={
                message.role === 'user'
                  ? 'ml-auto max-w-[85%] space-y-2'
                  : 'mr-auto max-w-[85%] space-y-2'
              }
            >
              <div
                className={
                  message.role === 'user'
                    ? 'rounded-2xl bg-campus-teal px-4 py-2.5 text-sm leading-relaxed text-white'
                    : 'rounded-2xl border border-campus-border bg-campus-mist px-4 py-2.5 text-sm leading-relaxed text-campus-ink'
                }
              >
                {message.content}
              </div>
              {message.role === 'assistant' && message.links && message.links.length > 0 ? (
                <div className="flex flex-wrap gap-2 px-1">
                  {message.links.map((link) => (
                    <Link
                      key={`${index}-${link.href}`}
                      href={link.href}
                      className="rounded-lg border border-campus-border bg-white px-2.5 py-1 text-xs font-medium text-campus-teal transition hover:border-campus-teal hover:bg-campus-sky"
                    >
                      {link.label}
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>
          ))}
          <div ref={bottomRef} />
        </div>
        <form
          onSubmit={(e) => void handleSend(e)}
          className="flex flex-col gap-2 border-t border-campus-border bg-white p-3 sm:flex-row sm:p-4"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about reporting, matching, or verification..."
            className="min-h-11 flex-1 rounded-lg border border-campus-border px-3 py-2.5 text-base outline-none ring-campus-teal focus:ring-2"
            aria-label="Chat message"
          />
          <Button type="submit" disabled={loading} className="w-full sm:w-auto">
            {loading ? '...' : 'Send'}
          </Button>
        </form>
      </Surface>
    </div>
  )
}
