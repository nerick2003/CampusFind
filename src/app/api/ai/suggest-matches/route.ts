import { NextResponse } from 'next/server'
import OpenAI from 'openai'
import { z } from 'zod'
import { suggestMatchesSchema } from '@/lib/schemas'
import { getAdminDb, verifyIdToken } from '@/lib/firebase/admin'
import { scoreItemPair } from '@/lib/matching/rule-based'
import type { LostFoundItem } from '@/types'

const aiSuggestionSchema = z.object({
  suggestions: z.array(
    z.object({
      candidateId: z.string(),
      score: z.number().min(0).max(1),
      rationale: z.string(),
    })
  ),
})

const mapItem = (id: string, data: Record<string, unknown>): LostFoundItem => ({
  id,
  type: data.type as LostFoundItem['type'],
  title: String(data.title ?? ''),
  category: data.category as LostFoundItem['category'],
  description: String(data.description ?? ''),
  color: String(data.color ?? ''),
  location: String(data.location ?? ''),
  dateEvent: String(data.dateEvent ?? ''),
  identifyingMarks: '',
  photoUrl: (data.photoUrl as string | null) ?? null,
  status: data.status as LostFoundItem['status'],
  reporterId: String(data.reporterId ?? ''),
  reporterName: String(data.reporterName ?? ''),
  storageLocation: (data.storageLocation as string | null) ?? null,
  createdAt: String(data.createdAt ?? ''),
  updatedAt: String(data.updatedAt ?? ''),
})

export async function POST(request: Request) {
  try {
    const decoded = await verifyIdToken(request.headers.get('authorization'))
    if (!decoded) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { itemId } = suggestMatchesSchema.parse(body)
    const db = getAdminDb()

    const itemSnap = await db.collection('items').doc(itemId).get()
    if (!itemSnap.exists) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 })
    }

    const source = mapItem(itemSnap.id, (itemSnap.data() ?? {}) as Record<string, unknown>)
    const opposite = source.type === 'lost' ? 'found' : 'lost'
    const candidatesSnap = await db
      .collection('items')
      .where('type', '==', opposite)
      .limit(40)
      .get()

    const candidates = candidatesSnap.docs
      .map((docSnap) => mapItem(docSnap.id, docSnap.data() as Record<string, unknown>))
      .filter((item) => !['returned', 'archived'].includes(item.status))

    if (candidates.length === 0) {
      return NextResponse.json({ matches: [] })
    }

    let suggestions: Array<{
      candidateId: string
      score: number
      rationale: string
    }> = []

    if (process.env.OPENAI_API_KEY) {
      const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
      const compactCandidates = candidates.slice(0, 20).map((c) => ({
        id: c.id,
        title: c.title,
        category: c.category,
        color: c.color,
        location: c.location,
        dateEvent: c.dateEvent,
        description: c.description.slice(0, 280),
      }))

      const completion = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              'You match campus lost and found item reports. Return JSON {"suggestions":[{"candidateId":"...","score":0-1,"rationale":"..."}]}. Only use provided candidate IDs. Prefer high-confidence overlaps on category, color, location, date, and description. Max 5 suggestions.',
          },
          {
            role: 'user',
            content: JSON.stringify({
              source: {
                id: source.id,
                type: source.type,
                title: source.title,
                category: source.category,
                color: source.color,
                location: source.location,
                dateEvent: source.dateEvent,
                description: source.description.slice(0, 400),
              },
              candidates: compactCandidates,
            }),
          },
        ],
        temperature: 0.2,
      })

      const raw = completion.choices[0]?.message?.content ?? '{"suggestions":[]}'
      const parsedAi = aiSuggestionSchema.parse(JSON.parse(raw))
      suggestions = parsedAi.suggestions
        .filter((s) => candidates.some((c) => c.id === s.candidateId))
        .slice(0, 5)
    } else {
      suggestions = candidates
        .map((candidate) => {
          const lost = source.type === 'lost' ? source : candidate
          const found = source.type === 'found' ? source : candidate
          const scored = scoreItemPair(lost, found)
          return {
            candidateId: candidate.id,
            score: scored.score,
            rationale: `Fallback scoring: ${scored.rationale}`,
          }
        })
        .filter((s) => s.score >= 0.45)
        .sort((a, b) => b.score - a.score)
        .slice(0, 5)
    }

    const created: string[] = []
    for (const suggestion of suggestions) {
      const candidate = candidates.find((c) => c.id === suggestion.candidateId)
      if (!candidate) continue
      const lostItemId = source.type === 'lost' ? source.id : candidate.id
      const foundItemId = source.type === 'found' ? source.id : candidate.id

      const existing = await db
        .collection('matches')
        .where('lostItemId', '==', lostItemId)
        .where('foundItemId', '==', foundItemId)
        .where('source', '==', 'ai')
        .limit(1)
        .get()

      if (!existing.empty) continue

      const ref = await db.collection('matches').add({
        lostItemId,
        foundItemId,
        score: suggestion.score,
        source: 'ai',
        rationale: suggestion.rationale,
        status: 'suggested',
        createdAt: new Date().toISOString(),
      })
      created.push(ref.id)

      await db.collection('notifications').add({
        userId: candidate.reporterId,
        type: 'ai_match',
        message: `AI suggested a potential match related to "${candidate.title}".`,
        relatedId: source.id,
        read: false,
        createdAt: new Date().toISOString(),
      })

      if (source.status === 'lost' || source.status === 'found') {
        await db.collection('items').doc(source.id).update({
          status: 'matching',
          updatedAt: new Date().toISOString(),
        })
      }
    }

    return NextResponse.json({ matches: created, count: created.length })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Suggest matches failed'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}
