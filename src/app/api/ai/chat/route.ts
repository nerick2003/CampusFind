import { NextResponse } from 'next/server'
import OpenAI from 'openai'
import { campusAssistant } from '@/lib/ai/campus-assistant'
import { chatRequestSchema } from '@/lib/schemas'
import { getAdminDb, isAdminConfigured, verifyIdToken } from '@/lib/firebase/admin'

const SYSTEM_PROMPT = `You are CampusFind's campus lost-and-found assistant.
Help students, faculty, and staff with:
- reporting lost or found items
- searching listings
- understanding potential matches
- preparing ownership verification answers
- explaining claim, admin approval, and item release steps

CampusFind workflow: Report → Match → Claim → Verify Ownership → Admin Approval → Return.

Be concise, practical, and campus-focused. Suggest these routes when relevant:
- /items/lost/new (Report Lost)
- /items/found/new (Report Found)
- /search (Search listings)
- /claims (My Claims)
- /chat (this assistant)

Do not invent campus policies. If unsure, tell the user to contact campus lost-and-found staff.
Never request payment or promise automatic release without admin verification.`

const generateReply = async (
  message: string,
  priorMessages: Array<{ role: string; content: string }>
) => {
  const local = campusAssistant(message)

  if (!process.env.OPENAI_API_KEY) {
    return local
  }

  try {
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        ...priorMessages
          .filter((m) => m.role === 'user' || m.role === 'assistant')
          .map((m) => ({
            role: m.role as 'user' | 'assistant',
            content: m.content,
          })),
        { role: 'user', content: message },
      ],
      temperature: 0.4,
    })

    const reply =
      completion.choices[0]?.message?.content?.trim() || local.reply

    return { reply, links: local.links }
  } catch {
    return local
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const parsed = chatRequestSchema.parse(body)
    const localFallback = campusAssistant(parsed.message)

    if (!isAdminConfigured()) {
      return NextResponse.json({
        reply: localFallback.reply,
        links: localFallback.links,
      })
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
        ? (existing.data()?.messages as Array<{ role: string; content: string }>)
        : []

    const { reply, links } = await generateReply(parsed.message, priorMessages)

    const messages = [
      ...priorMessages,
      { role: 'user', content: parsed.message, createdAt: now },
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
    const message = error instanceof Error ? error.message : 'Chat failed'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}
