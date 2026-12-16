'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { campusAssistant, type AssistantLink } from '@/lib/ai/campus-assistant'
import { authHeaders } from '@/lib/auth/token'
import { CHAT_STORAGE_KEY } from '@/lib/chat-storage'
import { CHAT_MAX_HISTORY, CHAT_MAX_HISTORY_CHARS, CHAT_MAX_IMAGES } from '@/lib/schemas'
import { PageHeader } from '@/components/ui/page-header'
import { Surface } from '@/components/ui/surface'
import {
  ArrowRightIcon,
  ImageIcon,
  PackageIcon,
  PlusIcon,
  SearchIcon,
  SendIcon,
  ShieldCheckIcon,
  SparklesIcon,
  TagIcon,
  XIcon,
} from '@/components/ui/icons'
import { cn } from '@/lib/utils'
import type { ChatMessage } from '@/types'

type DisplayMessage = ChatMessage & {
  links?: AssistantLink[]
  images?: string[]
  /** What the server searched listings for on this user turn; sent back so follow-ups refine it. */
  searchQuery?: string
}

type Attachment = { id: string; url: string; name: string }

const MAX_SOURCE_BYTES = 15 * 1024 * 1024
const MAX_DIMENSION = 1280

/** Downscale an image file to a JPEG data URL so uploads stay small. */
const fileToDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width, img.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(img.width * scale)
      canvas.height = Math.round(img.height * scale)
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        URL.revokeObjectURL(objectUrl)
        reject(new Error('Could not process image'))
        return
      }
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(objectUrl)
      resolve(canvas.toDataURL('image/jpeg', 0.85))
    }
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error(`Could not read ${file.name || 'image'}`))
    }
    img.src = objectUrl
  })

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

const welcomeMessage = (): DisplayMessage => ({
  role: 'assistant',
  content:
    'Hi! I am the CampusFind assistant. I can help you report lost or found items, explain claiming and verification, and suggest what to do next.',
  createdAt: new Date().toISOString(),
  links: [
    { href: '/items/lost/new', label: 'Report Lost' },
    { href: '/items/found/new', label: 'Report Found' },
    { href: '/search', label: 'Search listings' },
  ],
})

type StoredChat = { messages: DisplayMessage[]; sessionId: string | null }

const loadStoredChat = (): StoredChat | null => {
  try {
    const raw = sessionStorage.getItem(CHAT_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as StoredChat
    return Array.isArray(parsed.messages) && parsed.messages.length > 0 ? parsed : null
  } catch {
    return null
  }
}

/** Saves the chat for this browser tab. Photos are replaced by a count to stay within storage limits. */
const saveStoredChat = (chat: StoredChat) => {
  try {
    const messages = chat.messages.map(({ images, ...rest }) =>
      images && images.length > 0 ? { ...rest, imageCount: images.length } : rest
    )
    sessionStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify({ ...chat, messages }))
  } catch {
    // Storage full or unavailable: the chat still works, it just won't survive navigation
  }
}

/** Recent text turns sent to the server so the AI remembers the conversation. */
const toHistory = (messages: DisplayMessage[]) =>
  messages
    .filter((m): m is DisplayMessage & { role: 'user' | 'assistant' } =>
      m.role === 'user' || m.role === 'assistant'
    )
    .slice(1) // skip the welcome message
    .slice(-CHAT_MAX_HISTORY)
    .map((m) => {
      const imageCount = m.images?.length ?? m.imageCount ?? 0
      return {
        role: m.role,
        content: m.content.slice(0, CHAT_MAX_HISTORY_CHARS),
        ...(imageCount > 0 ? { imageCount: Math.min(imageCount, CHAT_MAX_IMAGES) } : {}),
        ...(m.searchQuery ? { searchQuery: m.searchQuery.slice(0, 200) } : {}),
      }
    })

export default function ChatPage() {
  const [messages, setMessages] = useState<DisplayMessage[]>(() => [welcomeMessage()])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [attachments, setAttachments] = useState<Attachment[]>([])
  const [attachError, setAttachError] = useState('')
  const [sessionId, setSessionId] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLTextAreaElement | null>(null)
  // Latest values for async callbacks (avoids stale closures)
  const messagesRef = useRef(messages)
  const sessionIdRef = useRef(sessionId)
  const restoredRef = useRef(false)

  // Restore the conversation saved in this browser tab (runs before the `?q=` effect below)
  useEffect(() => {
    const stored = loadStoredChat()
    if (stored) {
      messagesRef.current = stored.messages
      sessionIdRef.current = stored.sessionId
      setMessages(stored.messages)
      setSessionId(stored.sessionId)
    }
    restoredRef.current = true
  }, [])

  useEffect(() => {
    messagesRef.current = messages
    sessionIdRef.current = sessionId
    if (restoredRef.current) saveStoredChat({ messages, sessionId })
  }, [messages, sessionId])

  const startNewChat = () => {
    if (loading) return
    const fresh = [welcomeMessage()]
    messagesRef.current = fresh
    sessionIdRef.current = null
    setMessages(fresh)
    setSessionId(null)
    setAttachments([])
    setAttachError('')
    setInput('')
    inputRef.current?.focus()
  }

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }, [messages, loading])

  // Send a question handed over from the dashboard (`/chat?q=...`) once on load
  const sentInitialRef = useRef(false)
  useEffect(() => {
    if (sentInitialRef.current) return
    sentInitialRef.current = true
    const q = new URLSearchParams(window.location.search).get('q')?.trim()
    if (!q) return
    window.history.replaceState(null, '', window.location.pathname)
    void sendMessage(q)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Auto-grow the composer up to a few lines
  useEffect(() => {
    const el = inputRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`
  }, [input])

  const addFiles = async (files: FileList | File[]) => {
    setAttachError('')
    const list = Array.from(files)
    const images = list.filter((file) => file.type.startsWith('image/'))
    if (images.length < list.length) setAttachError('Only image files can be attached.')

    const room = CHAT_MAX_IMAGES - attachments.length
    if (room <= 0) {
      setAttachError(`You can attach up to ${CHAT_MAX_IMAGES} images per message.`)
      return
    }
    if (images.length > room) {
      setAttachError(`Only the first ${room} image${room === 1 ? '' : 's'} were added (max ${CHAT_MAX_IMAGES}).`)
    }

    const added: Attachment[] = []
    for (const file of images.slice(0, room)) {
      if (file.size > MAX_SOURCE_BYTES) {
        setAttachError(`${file.name} is larger than 15 MB.`)
        continue
      }
      try {
        added.push({ id: crypto.randomUUID(), url: await fileToDataUrl(file), name: file.name })
      } catch (err) {
        setAttachError(err instanceof Error ? err.message : 'Could not read image')
      }
    }
    if (added.length > 0) {
      setAttachments((prev) => [...prev, ...added].slice(0, CHAT_MAX_IMAGES))
    }
    inputRef.current?.focus()
  }

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id))
    setAttachError('')
  }

  const requestReply = async (
    message: string,
    images: string[],
    history: ReturnType<typeof toHistory>
  ) => {
    try {
      let headers: Record<string, string> = { 'Content-Type': 'application/json' }
      try {
        headers = await authHeaders()
      } catch {
        // Not signed in: the API still answers when server auth is not configured
      }
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers,
        body: JSON.stringify({ message, images, history, sessionId: sessionIdRef.current }),
      })
      const data = (await res.json()) as {
        reply?: string
        links?: AssistantLink[]
        sessionId?: string
        searchQuery?: string
        error?: string
      }
      if (!res.ok || !data.reply) throw new Error(data.error || 'Assistant unavailable')
      if (data.sessionId) setSessionId(data.sessionId)
      return { reply: data.reply, links: data.links ?? [], searchQuery: data.searchQuery }
    } catch {
      // Fall back to the built-in assistant so chat always works
      await new Promise((resolve) => setTimeout(resolve, 300))
      return { ...campusAssistant(message, { imageCount: images.length }), searchQuery: undefined }
    }
  }

  const sendMessage = async (text: string) => {
    const userMessage = text.trim()
    const images = attachments.map((a) => a.url)
    if ((!userMessage && images.length === 0) || loading) return
    // History is everything before this new message
    const history = toHistory(messagesRef.current)
    setInput('')
    setAttachments([])
    setAttachError('')
    setMessages((prev) => [
      ...prev,
      {
        role: 'user',
        content: userMessage,
        createdAt: new Date().toISOString(),
        images: images.length > 0 ? images : undefined,
      },
    ])
    setLoading(true)

    const result = await requestReply(userMessage, images, history)
    setMessages((prev) => [
      // Remember what this turn searched for on the user's message (the last one in the list)
      ...(result.searchQuery
        ? prev.map((m, i) =>
            i === prev.length - 1 && m.role === 'user' ? { ...m, searchQuery: result.searchQuery } : m
          )
        : prev),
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

  const handlePaste = (event: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const files = Array.from(event.clipboardData.files).filter((f) => f.type.startsWith('image/'))
    if (files.length > 0) {
      event.preventDefault()
      void addFiles(files)
    }
  }

  const canSend = !loading && (input.trim().length > 0 || attachments.length > 0)

  const showSuggestions = messages.length === 1 && !loading

  return (
    <div className="mx-auto max-w-6xl page-stack">
      {/* On phones the chat fills the screen; the panel header already names the assistant */}
      <div className="hidden md:block">
        <PageHeader
          title="Campus assistant"
          description="Ask how to report items, claim found property, or share a photo of an item for help describing it."
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        {/* Chat panel */}
        <Surface className="flex h-[calc(100dvh-11.25rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] min-h-88 flex-col overflow-hidden p-0 sm:p-0 md:h-[calc(100dvh-15rem)] md:min-h-120">
          <div className="flex items-center gap-3 border-b border-campus-border bg-campus-mist/60 px-4 py-3 sm:px-5">
            <AssistantAvatar className="h-10 w-10" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold leading-tight text-campus-ink">CampusFind Assistant</p>
              <p className="flex items-center gap-1.5 text-xs text-campus-muted">
                <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden />
                Online · send text or photos
              </p>
            </div>
            {messages.length > 1 ? (
              <button
                type="button"
                onClick={startNewChat}
                disabled={loading}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-campus-border bg-campus-surface px-3 py-1.5 text-xs font-medium text-campus-ink transition hover:border-campus-teal hover:text-campus-teal disabled:cursor-not-allowed disabled:opacity-40"
              >
                <PlusIcon className="h-3.5 w-3.5" />
                New chat
              </button>
            ) : null}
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
                    {message.images && message.images.length > 0 ? (
                      <div
                        className={cn(
                          'grid gap-1.5',
                          message.images.length > 1 ? 'grid-cols-2' : 'grid-cols-1'
                        )}
                      >
                        {message.images.map((src, i) => (
                          <a
                            key={i}
                            href={src}
                            target="_blank"
                            rel="noreferrer"
                            className="block overflow-hidden rounded-xl border border-campus-border shadow-sm"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={src}
                              alt={`Attachment ${i + 1}`}
                              className="max-h-56 w-full object-cover sm:max-h-64"
                            />
                          </a>
                        ))}
                      </div>
                    ) : message.imageCount ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-campus-border bg-campus-mist px-3 py-1 text-xs text-campus-muted">
                        <ImageIcon className="h-3.5 w-3.5" />
                        {message.imageCount === 1 ? '1 photo' : `${message.imageCount} photos`}
                      </span>
                    ) : null}
                    {message.content ? (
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
                    ) : null}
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
            {attachments.length > 0 ? (
              <div className="mb-2 flex flex-wrap gap-2">
                {attachments.map((a) => (
                  <div
                    key={a.id}
                    className="relative h-16 w-16 overflow-hidden rounded-lg border border-campus-border"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={a.url} alt={a.name || 'Attachment'} className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeAttachment(a.id)}
                      className="absolute right-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black/80"
                      aria-label={`Remove ${a.name || 'image'}`}
                    >
                      <XIcon className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
            {attachError ? (
              <p className="mb-2 px-1 text-xs text-red-600 dark:text-red-400" role="alert">
                {attachError}
              </p>
            ) : null}
            <div className="flex items-end gap-2 rounded-2xl border border-campus-border bg-campus-canvas px-3 py-2 transition focus-within:border-campus-teal focus-within:ring-2 focus-within:ring-campus-teal/30">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                hidden
                onChange={(e) => {
                  if (e.target.files) void addFiles(e.target.files)
                  e.target.value = ''
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={loading || attachments.length >= CHAT_MAX_IMAGES}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-campus-muted transition hover:bg-campus-mist hover:text-campus-teal disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Attach images"
                title={`Attach images (up to ${CHAT_MAX_IMAGES})`}
              >
                <ImageIcon className="h-5 w-5" />
              </button>
              <textarea
                ref={inputRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                onPaste={handlePaste}
                placeholder={
                  attachments.length > 0
                    ? 'Add a note about the photo (optional)...'
                    : 'Ask a question or attach a photo of an item...'
                }
                className="max-h-36 min-h-9 flex-1 resize-none bg-transparent py-1.5 text-base text-campus-ink outline-none placeholder:text-campus-muted sm:text-sm"
                aria-label="Chat message"
              />
              <button
                type="submit"
                disabled={!canSend}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-campus-teal text-white transition hover:bg-campus-teal-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Send message"
              >
                <SendIcon className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1.5 hidden px-1 text-[11px] text-campus-muted sm:block">
              Press Enter to send · Shift + Enter for a new line · Paste or attach up to {CHAT_MAX_IMAGES} images
            </p>
          </form>
        </Surface>

        {/* Side panel */}
        <aside className="hidden flex-col gap-4 lg:flex">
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
