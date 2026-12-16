import { NextResponse } from 'next/server'
import { z } from 'zod'
import { aiJson, getAiProvider, logAiError } from '@/lib/ai/provider'
import { suggestMatchesSchema } from '@/lib/schemas'
import { getAdminDb, isAdminConfigured, verifyIdToken } from '@/lib/firebase/admin'
import { checkRateLimit } from '@/lib/rate-limit'
import { isDatePlausible, scoreAgainst } from '@/lib/matching/rule-based'
import type { LostFoundItem } from '@/types'

/** AI suggestions below this confidence are dropped instead of notifying anyone. */
const AI_MIN_SCORE = 0.5
/** How many candidates the AI reviews: the most relevant by rule score, newest first on ties. */
const AI_CANDIDATE_LIMIT = 25
/** Per-user cap: each call may hit the AI provider and scans every opposite-type item. */
const MATCH_RATE_LIMIT = 10
const MATCH_RATE_WINDOW_MS = 5 * 60 * 1000

const aiSuggestionSchema = z.object({
  suggestions: z.array(
    z.object({
      candidateId: z.string(),
      score: z.number(),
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
    if (!isAdminConfigured()) {
      return NextResponse.json({ error: 'AI matching is not configured' }, { status: 503 })
    }

    const limit = checkRateLimit(`ai-match:${decoded.uid}`, MATCH_RATE_LIMIT, MATCH_RATE_WINDOW_MS)
    if (!limit.ok) {
      return NextResponse.json(
        { error: 'Too many requests' },
        { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
      )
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
      .get()

    // Pre-rank every open candidate with the rule scorer so the AI sees the most likely ones,
    // and drop pairs where the item was found before it was lost.
    const ranked = candidatesSnap.docs
      .map((docSnap) => mapItem(docSnap.id, docSnap.data() as Record<string, unknown>))
      .filter((item) => !['returned', 'archived'].includes(item.status))
      .map((candidate) => ({ candidate, rule: scoreAgainst(source, candidate) }))
      .filter(({ rule }) => isDatePlausible(rule.lost, rule.found))
      .sort(
        (a, b) =>
          b.rule.score - a.rule.score ||
          b.candidate.createdAt.localeCompare(a.candidate.createdAt)
      )
    const candidates = ranked.map(({ candidate }) => candidate)

    if (candidates.length === 0) {
      return NextResponse.json({ matches: [] })
    }

    let suggestions: Array<{
      candidateId: string
      score: number
      rationale: string
    }> | null = null

    if (getAiProvider()) {
      const compactCandidates = candidates.slice(0, AI_CANDIDATE_LIMIT).map((c) => ({
        id: c.id,
        title: c.title,
        category: c.category,
        color: c.color,
        location: c.location,
        dateEvent: c.dateEvent,
        description: c.description.slice(0, 280),
      }))

      try {
        const parsedAi = await aiJson({
          schema: aiSuggestionSchema,
          system:
            'You match campus lost and found item reports. Given a source item and candidate items of the opposite type, suggest the candidates most likely to be the same physical item. Only use provided candidate IDs. Score each from 0 to 1 and give a one-sentence rationale. Judge whether it is the same physical object: the kind of item in the title and description must agree (a phone is not a charger), colors must be compatible, and the location and date must fit (an item cannot be found before it was lost). Sharing only a category and a common color is NOT enough; score such pairs below 0.5. At most 5 suggestions; return an empty list if nothing is plausible.',
          user: JSON.stringify({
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
        })

        if (parsedAi) {
          suggestions = parsedAi.suggestions
            .filter((s) => candidates.some((c) => c.id === s.candidateId))
            .map((s) => ({ ...s, score: Math.min(1, Math.max(0, s.score)) }))
            .filter((s) => s.score >= AI_MIN_SCORE)
            .sort((a, b) => b.score - a.score)
            .slice(0, 5)
        }
      } catch (error) {
        // e.g. free-tier rate limit: fall through to rule-based scoring
        logAiError('ai/suggest-matches', error)
      }
    }

    if (!suggestions) {
      suggestions = ranked
        .filter(({ rule }) => rule.isMatch)
        .slice(0, 5)
        .map(({ candidate, rule }) => ({
          candidateId: candidate.id,
          score: rule.score,
          rationale: `Fallback scoring: ${rule.rationale}`,
        }))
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
