import { NextResponse } from 'next/server'
import { ZodError } from 'zod'
import { campusAssistant } from '@/lib/ai/campus-assistant'
import { ClaudeRefusalError } from '@/lib/ai/claude'
import { aiChat, getAiProvider, logAiError } from '@/lib/ai/provider'
import type { ChatTurn } from '@/lib/ai/types'
import { chatRequestSchema } from '@/lib/schemas'
import { getAdminDb, isAdminConfigured, verifyIdToken } from '@/lib/firebase/admin'

// Base64 images can be a few MB per request
export const maxDuration = 60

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

Do not invent campus policies. If unsure, tell the user to contact campus lost-and-found staff.
Never request payment or promise automatic release without admin verification.`

type StoredMessage = { role: string; content: string; imageCount?: number }

const describeImages = (count: number) =>
  count === 1 ? '[1 image attached]' : `[${count} images attached]`

const generateReply = async (
  message: string,
  images: string[],
  priorMessages: StoredMessage[]
) => {
  const local = campusAssistant(message, { imageCount: images.length })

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

    const reply = await aiChat({ system: SYSTEM_PROMPT, history, userText, images })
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
    const body = await request.json()
    const parsed = chatRequestSchema.parse(body)

    if (!isAdminConfigured()) {
      const { reply, links } = await generateReply(parsed.message, parsed.images, parsed.history)
      return NextResponse.json({ reply, links })
    }

    const decoded = await verifyIdToken(request.headers.get('authorization'))
    if (!decoded) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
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

    const { reply, links } = await generateReply(
      parsed.message,
      parsed.images,
      // Prefer the stored session; fall back to what the browser sent (e.g. a new server session)
      priorMessages.length > 0 ? priorMessages : parsed.history
    )

    // Image data is not persisted (Firestore docs are capped at 1 MB); only the count is kept.
    const userEntry: Record<string, unknown> = {
      role: 'user',
      content: parsed.message,
      createdAt: now,
    }
    if (parsed.images.length > 0) userEntry.imageCount = parsed.images.length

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
