import { NextResponse } from 'next/server'
import { ZodError } from 'zod'
import { campusAssistant } from '@/lib/ai/campus-assistant'
import { ClaudeRefusalError } from '@/lib/ai/claude'
import { aiChat, getAiProvider, logAiError } from '@/lib/ai/provider'
import type { ChatTurn } from '@/lib/ai/types'
import { chatRequestSchema } from '@/lib/schemas'
import { getAdminDb, isAdminConfigured, verifyIdToken } from '@/lib/firebase/admin'
import { checkRateLimit } from '@/lib/rate-limit'
import {
  describeListings,
  describePhotosForSearch,
  listingLinks,
  localListingReply,
  resolveListingQuery,
  safeSearchListings,
  serializeQuery,
  type ListingHit,
  type ListingQuery,
} from '@/lib/ai/listing-search'

// Base64 images can be a few MB per request
export const maxDuration = 60

/** Per-user cap on chat requests (each may call the paid/free-tier AI provider). */
const CHAT_RATE_LIMIT = 20
const CHAT_RATE_WINDOW_MS = 5 * 60 * 1000

const SYSTEM_PROMPT = `You are CampusFind's campus lost-and-found assistant.
Help students, faculty, and staff with:
- reporting lost or found items
- searching listings
- understanding potential matches
- preparing ownership verification answers
- explaining claim, admin approval, and item release steps

CampusFind workflow: Report → Match → Claim → Verify Ownership → Admin Approval → Return.

Users may attach photos. When they do:
- Describe the item briefly: likely category, color, brand/model if visible, condition, and distinctive features.
- Suggest a short public title and description they could use in a report.
- Point out unique marks (serial numbers, stickers, engravings, contents) that should go in the PRIVATE identifying details field rather than the public listing. Do not repeat full serial numbers, ID numbers, card numbers, or other sensitive data you can read in the image.
- If the photo shows a student ID, bank card, or document, remind them not to post it publicly and to hand it to campus lost-and-found staff.
- If the image is unrelated to lost-and-found, say so politely and steer back to how you can help.

Be concise, practical, and campus-focused. Write plain text only: no Markdown (no **bold**, headings, or [text](url) links). The app shows replies as plain text and adds link buttons for you. Use short paragraphs or simple "1." / "-" lists.
When relevant, point users to these pages by their name, never by URL path (link buttons are added below your reply):
- Report Lost
- Report Found
- Search listings
- My Claims

You can see real CampusFind listings. When the user describes an item or asks whether something was reported, the server searches open listings and adds a LISTING SEARCH block below. When it is present:
- If it lists items, tell the user plainly which listings look like theirs: title, whether it is a lost or found report, color, location, and date. Say they can open each one with the buttons below your reply, and claim it from the item page if it is theirs.
- If someone lost an item, found reports are the ones that could be theirs; if they found an item, lost reports show who may own it. Mention this when it helps.
- If it says nothing matches, say no current listing matches, then suggest Report Lost or Report Found and checking back later.
- Only mention listings from that block; never invent listings. Never reveal or guess private identifying details.

Do not invent campus policies. If unsure, tell the user to contact campus lost-and-found staff.
Never request payment or promise automatic release without admin verification.`

type StoredMessage = { role: string; content: string; imageCount?: number; searchQuery?: string }

type ListingSearch = { query: ListingQuery; hits: ListingHit[] | null }

/**
 * Searches open listings for the item this turn is about: named in the message, shown in an
 * attached photo, or carried over from earlier turns ("what about a blue one?").
 */
const runListingSearch = async (
  message: string,
  images: string[],
  prior: StoredMessage[],
  idToken: string | null
): Promise<ListingSearch | null> => {
  const photoDescription = await describePhotosForSearch(images)
  const query = resolveListingQuery(message, photoDescription, prior)
  if (!query) return null
  return { query, hits: await safeSearchListings(query, idToken) }
}

const bearerToken = (header: string | null) =>
  header?.startsWith('Bearer ') ? header.slice('Bearer '.length).trim() || null : null

const describeImages = (count: number) =>
  count === 1 ? '[1 image attached]' : `[${count} images attached]`

const generateReply = async (
  message: string,
  images: string[],
  priorMessages: StoredMessage[],
  search: ListingSearch | null
) => {
  const listings = search?.hits ?? null
  const base = campusAssistant(message, { imageCount: images.length })
  // Put links to the matching listings first, then the usual page links.
  const local =
    listings && listings.length > 0
      ? {
          reply: images.length > 0 ? base.reply : localListingReply(listings),
          links: [...listingLinks(listings), ...base.links].slice(0, 7),
        }
      : base

  if (!getAiProvider()) {
    return local
  }

  try {
    const userText =
      message.trim() ||
      (images.length === 1
        ? 'I am sharing a photo of an item.'
        : 'I am sharing photos of an item.')

    // Prior turns from Firestore (text only; images aren't persisted). Must start with a user turn.
    const history: ChatTurn[] = priorMessages
      .filter((m) => (m.role === 'user' || m.role === 'assistant') && (m.content || m.imageCount))
      .slice(-20)
      .map((m) => ({
        role: m.role as 'user' | 'assistant',
        content:
          (m.imageCount ? `${m.content} ${describeImages(m.imageCount)}` : m.content).trim() ||
          '(empty)',
      }))
    while (history.length > 0 && history[0].role !== 'user') history.shift()

    const system =
      search && listings
        ? `${SYSTEM_PROMPT}\n\n${describeListings(listings, search.query)}`
        : SYSTEM_PROMPT
    const reply = await aiChat({ system, history, userText, images })
    return { reply: reply || local.reply, links: local.links }
  } catch (error) {
    if (error instanceof ClaudeRefusalError) {
      return {
        reply:
          "Sorry, I can't help with that. I can help with reporting lost or found items, searching listings, and claims.",
        links: local.links,
      }
    }
    logAiError('ai/chat', error)
    return local
  }
}

export async function POST(request: Request) {
  try {
    // Always require a signed-in user: this route spends the server's AI API key.
    const decoded = await verifyIdToken(request.headers.get('authorization'))
    if (!decoded) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const limit = checkRateLimit(`ai-chat:${decoded.uid}`, CHAT_RATE_LIMIT, CHAT_RATE_WINDOW_MS)
    if (!limit.ok) {
      return NextResponse.json(
        { error: 'Too many messages. Please wait a moment and try again.' },
        { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
      )
    }

    const body = await request.json()
    const parsed = chatRequestSchema.parse(body)

    const idToken = bearerToken(request.headers.get('authorization'))

    if (!isAdminConfigured()) {
      // No service account: answer without server-side session persistence. Listings are read
      // through Firestore's REST API as the signed-in user instead.
      const search = await runListingSearch(parsed.message, parsed.images, parsed.history, idToken)
      const { reply, links } = await generateReply(
        parsed.message,
        parsed.images,
        parsed.history,
        search
      )
      return NextResponse.json({
        reply,
        links,
        searchQuery: search ? serializeQuery(search.query) : undefined,
      })
    }

    const db = getAdminDb()
    const now = new Date().toISOString()

    const sessionRef = parsed.sessionId
      ? db.collection('chatSessions').doc(parsed.sessionId)
      : db.collection('chatSessions').doc()

    const existing = parsed.sessionId ? await sessionRef.get() : null

    if (existing?.exists && existing.data()?.userId !== decoded.uid) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const priorMessages =
      existing?.exists && Array.isArray(existing.data()?.messages)
        ? (existing.data()?.messages as StoredMessage[])
        : []

    // Prefer the stored session; fall back to what the browser sent (e.g. a new server session)
    const prior = priorMessages.length > 0 ? priorMessages : parsed.history
    const search = await runListingSearch(parsed.message, parsed.images, prior, idToken)

    const { reply, links } = await generateReply(parsed.message, parsed.images, prior, search)

    // Image data is not persisted (Firestore docs are capped at 1 MB); only the count is kept.
    const userEntry: Record<string, unknown> = {
      role: 'user',
      content: parsed.message,
      createdAt: now,
    }
    if (parsed.images.length > 0) userEntry.imageCount = parsed.images.length
    if (search) userEntry.searchQuery = serializeQuery(search.query)

    const messages = [
      ...priorMessages,
      userEntry,
      { role: 'assistant', content: reply, createdAt: now },
    ]

    await sessionRef.set(
      {
        userId: decoded.uid,
        messages,
        updatedAt: now,
        createdAt: existing?.exists ? existing.data()?.createdAt ?? now : now,
      },
      { merge: true }
    )

    return NextResponse.json({
      sessionId: sessionRef.id,
      reply,
      links,
      searchQuery: search ? serializeQuery(search.query) : undefined,
    })
  } catch (error) {
    const message =
      error instanceof ZodError
        ? error.issues[0]?.message ?? 'Invalid request'
        : error instanceof Error
          ? error.message
          : 'Chat failed'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}
