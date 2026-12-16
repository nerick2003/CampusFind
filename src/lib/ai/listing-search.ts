import { z } from 'zod'
import { getAdminDb, isAdminConfigured } from '@/lib/firebase/admin'
import { tokenize } from '@/lib/matching/rule-based'
import type { ItemType } from '@/types'
import type { AssistantLink } from './campus-assistant'
import { aiJson, getAiProvider, logAiError } from './provider'

/** Public fields of a listing the assistant may mention. Never includes identifying details. */
export type ListingHit = {
  id: string
  type: ItemType
  title: string
  category: string
  color: string
  location: string
  dateEvent: string
  status: string
  description: string
}

/** A resolved search: the words to match and, if the user said so, which side of the board. */
export type ListingQuery = { text: string; type: ItemType | null }

/** A prior chat turn, as stored in the session or sent by the browser. */
export type PriorTurn = { role: string; content: string; searchQuery?: string }

const MAX_HITS = 5
const MAX_ITEMS_SCANNED = 500
const CLOSED_STATUSES = new Set(['returned', 'archived'])

// Chat filler that says nothing about the item itself.
const QUERY_NOISE = new Set([
  'can', 'could', 'would', 'will', 'search', 'searching', 'look', 'looking', 'find', 'finding',
  'check', 'show', 'see', 'list', 'listing', 'listed', 'post', 'posted', 'report', 'reported',
  'anyone', 'someone', 'somebody', 'anybody', 'any', 'there', 'is', 'my', 'me', 'it', 'help',
  'please', 'what', 'where', 'when', 'who', 'which', 'how', 'did', 'does', 'do', 'got', 'get',
  'on', 'in', 'at', 'of', 'to', 'an', 'a', 'or', 'if', 'yet', 'already', 'lost', 'found',
  'missing', 'item', 'items', 'thing', 'things', 'stuff', 'today', 'yesterday', 'pls', 'hello',
  'hi', 'hey', 'thanks', 'thank', 'need', 'want', 'know', 'tell', 'one', 'ones', 'mine',
  'claim', 'claiming', 'verify', 'verification', 'ownership', 'admin', 'approval', 'workflow',
  'step', 'steps', 'page', 'campus', 'campusfind', 'should', 'way', 'work', 'works', 'happen',
  'instead', 'another', 'other', 'same', 'too', 'also', 'then', 'those', 'these', 'them',
  'side', 'section', 'board', 'post', 'posts', 'image', 'photo', 'picture', 'attached',
])

const COLORS = new Set([
  'red', 'blue', 'green', 'yellow', 'black', 'white', 'grey', 'brown', 'pink', 'purple',
  'orange', 'violet', 'maroon', 'navy', 'beige', 'gold', 'silver', 'clear', 'cream', 'tan',
])

/** Words that point back at an item named earlier ("a blue one", "what about that"). */
const FOLLOW_UP = /\b(one|ones|it|that|those|them|same|instead|another|other)\b|\b(what|how) about\b/i

/** Which side of the board the user is asking about, if they said so ("on the lost", "found items"). */
export const detectListingType = (text: string): ItemType | null => {
  const t = text.toLowerCase()
  const lost = /\b(on|in|from|the) lost\b|\blost (items?|listings?|list|section|side|board|posts?)\b/.test(t)
  const found = /\b(on|in|from|the) found\b|\bfound (items?|listings?|list|section|side|board|posts?)\b/.test(t)
  if (lost && !found) return 'lost'
  if (found && !lost) return 'found'
  return null
}

const itemTokens = (text: string) => {
  const tokens = [...tokenize(text)].filter((t) => !QUERY_NOISE.has(t))
  return {
    colors: tokens.filter((t) => COLORS.has(t)),
    things: tokens.filter((t) => !COLORS.has(t)),
  }
}

const buildQuery = (colors: string[], things: string[], type: ItemType | null): ListingQuery | null => {
  if (colors.length + things.length === 0) return null
  return { text: [...new Set([...colors, ...things])].join(' '), type }
}

/** Stored form of a query, kept on the user's chat turn so follow-ups can build on it. */
export const serializeQuery = (query: ListingQuery) =>
  query.type ? `${query.text} on the ${query.type}` : query.text

/**
 * Works out what to search for from this message, a description of any attached photos, and the
 * conversation so far. "what about a blue one?" after "red bag on the lost" searches blue bags on
 * the lost side. Returns null when the turn is not about a specific item.
 */
export const resolveListingQuery = (
  message: string,
  photoDescription: string | null,
  prior: PriorTurn[]
): ListingQuery | null => {
  const current = itemTokens(`${message} ${photoDescription ?? ''}`)
  const currentType = detectListingType(message)

  // Named a kind of item (or sent a photo of one): search for exactly that.
  if (current.things.length > 0) return buildQuery(current.colors, current.things, currentType)

  const previousTurn = [...prior]
    .reverse()
    .filter((turn) => turn.role === 'user')
    .map((turn) => turn.searchQuery || turn.content)
    .find((text) => itemTokens(text).things.length > 0)
  if (!previousTurn) return buildQuery(current.colors, [], currentType)

  const isFollowUp = current.colors.length > 0 || currentType !== null || FOLLOW_UP.test(message)
  if (!isFollowUp) return null

  const previous = itemTokens(previousTurn)
  return buildQuery(
    current.colors.length > 0 ? current.colors : previous.colors,
    previous.things,
    currentType ?? detectListingType(previousTurn)
  )
}

const photoSchema = z.object({
  isItem: z.boolean(),
  item: z.string(),
  color: z.string(),
  keywords: z.string(),
})

/**
 * Asks the AI provider what object the photo shows, in a few plain words ("red backpack"), so
 * listings can be searched by it. Returns null without a provider or when the photo shows no item.
 */
export const describePhotosForSearch = async (images: string[]): Promise<string | null> => {
  if (images.length === 0 || !getAiProvider()) return null
  try {
    const result = await aiJson({
      schema: photoSchema,
      images,
      system:
        'You label photos for a campus lost-and-found search. Name the main object in plain everyday words. item: the kind of object, 1-3 words (e.g. "backpack", "water bottle", "umbrella", "wallet"). color: its main color(s) in plain words, or empty. keywords: up to 3 extra words a listing might use, such as brand or material, or empty. Never include serial numbers, names, ID or card numbers. Set isItem false if the photo does not show a lost-and-found item.',
      user: 'What item is in the photo?',
    })
    if (!result?.isItem) return null
    // Only color + kind of item: extra keywords ("school", "nylon") would let unrelated items match.
    return `${result.color} ${result.item}`.trim().slice(0, 120) || null
  } catch (error) {
    logAiError('ai/chat photo search', error)
    return null
  }
}

type RawItem = { id: string; data: Record<string, unknown> }

const fetchItemsAdmin = async (type: ItemType | null): Promise<RawItem[]> => {
  const col = getAdminDb().collection('items')
  const snap = await (type ? col.where('type', '==', type) : col).limit(MAX_ITEMS_SCANNED).get()
  return snap.docs.map((doc) => ({ id: doc.id, data: doc.data() as Record<string, unknown> }))
}

type RestValue = {
  stringValue?: string
  timestampValue?: string
  integerValue?: string
  doubleValue?: number
  booleanValue?: boolean
  nullValue?: null
}

const restValue = (value: RestValue | undefined): unknown => {
  if (!value) return undefined
  if ('stringValue' in value) return value.stringValue
  if ('timestampValue' in value) return value.timestampValue
  if ('integerValue' in value) return Number(value.integerValue)
  if ('doubleValue' in value) return value.doubleValue
  if ('booleanValue' in value) return value.booleanValue
  return null
}

/**
 * Reads items through the Firestore REST API as the signed-in user, so listing search works
 * without Firebase Admin credentials. Security rules apply exactly as they do in the browser.
 */
const fetchItemsAsUser = async (idToken: string, type: ItemType | null): Promise<RawItem[]> => {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
  if (!projectId) throw new Error('NEXT_PUBLIC_FIREBASE_PROJECT_ID is not set')

  const structuredQuery: Record<string, unknown> = {
    from: [{ collectionId: 'items' }],
    limit: MAX_ITEMS_SCANNED,
  }
  if (type) {
    structuredQuery.where = {
      fieldFilter: { field: { fieldPath: 'type' }, op: 'EQUAL', value: { stringValue: type } },
    }
  }

  const res = await fetch(
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents:runQuery`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
      body: JSON.stringify({ structuredQuery }),
      cache: 'no-store',
    }
  )
  if (!res.ok) throw new Error(`Firestore REST ${res.status}: ${await res.text()}`)

  const rows = (await res.json()) as Array<{
    document?: { name: string; fields?: Record<string, RestValue> }
  }>
  return rows
    .filter((row) => row.document)
    .map(({ document }) => ({
      id: document!.name.split('/').pop() ?? '',
      data: Object.fromEntries(
        Object.entries(document!.fields ?? {}).map(([key, value]) => [key, restValue(value)])
      ),
    }))
}

/**
 * Finds open listings that fit the query, so the assistant can name real items instead of only
 * pointing at the Search page. Uses Firebase Admin when configured, otherwise the user's ID token.
 */
export const searchListings = async (
  query: ListingQuery,
  idToken: string | null
): Promise<ListingHit[]> => {
  const { colors: queryColors, things: queryThings } = itemTokens(query.text)

  let items: RawItem[]
  if (isAdminConfigured()) items = await fetchItemsAdmin(query.type)
  else if (idToken) items = await fetchItemsAsUser(idToken, query.type)
  else throw new Error('No way to read listings: sign-in token missing')

  const scored: Array<{ hit: ListingHit; score: number; created: string }> = []
  for (const { id, data: d } of items) {
    const status = String(d.status ?? '')
    if (CLOSED_STATUSES.has(status)) continue

    const hit: ListingHit = {
      id,
      type: d.type as ItemType,
      title: String(d.title ?? ''),
      category: String(d.category ?? ''),
      color: String(d.color ?? ''),
      location: String(d.location ?? ''),
      dateEvent: String(d.dateEvent ?? ''),
      status,
      description: String(d.description ?? '').slice(0, 240),
    }

    const thingTokens = tokenize(`${hit.title} ${hit.category} ${hit.description}`)
    const colorTokens = tokenize(`${hit.color} ${hit.title} ${hit.description}`)
    const placeTokens = tokenize(hit.location)

    const thingHits = queryThings.filter((t) => thingTokens.has(t)).length
    const placeHits = queryThings.filter((t) => placeTokens.has(t)).length
    const colorHits = queryColors.filter((t) => colorTokens.has(t)).length

    // Asked for a kind of thing ("bag"): it must match. Asked for a color: it must match too.
    if (queryThings.length > 0 && thingHits + placeHits === 0) continue
    if (queryColors.length > 0 && colorHits === 0) continue

    scored.push({
      hit,
      score: thingHits * 2 + placeHits + colorHits * 1.5,
      created: String(d.createdAt ?? ''),
    })
  }

  return scored
    .sort((a, b) => b.score - a.score || b.created.localeCompare(a.created))
    .slice(0, MAX_HITS)
    .map(({ hit }) => hit)
}

/** Runs the search but never throws (chat must still answer). null = search unavailable. */
export const safeSearchListings = async (query: ListingQuery, idToken: string | null) => {
  try {
    return await searchListings(query, idToken)
  } catch (error) {
    console.error('[ai/chat] listing search failed', error)
    return null
  }
}

export const listingLinks = (hits: ListingHit[]): AssistantLink[] =>
  hits.map((hit) => ({
    href: `/items/${hit.id}`,
    label: `${hit.type === 'lost' ? 'Lost' : 'Found'}: ${hit.title}`.slice(0, 48),
  }))

/** Compact text block for the model's context. */
export const describeListings = (hits: ListingHit[], query: ListingQuery) => {
  const searched = `Searched for: "${query.text}" in ${query.type ? `${query.type} listings` : 'lost and found listings'}.`
  if (hits.length === 0) {
    return `LISTING SEARCH: ${searched} No open listings match.`
  }
  const lines = hits.map(
    (h, i) =>
      `${i + 1}. [${h.type.toUpperCase()}] "${h.title}" — category: ${h.category}; color: ${h.color || 'n/a'}; location: ${h.location || 'n/a'}; date: ${h.dateEvent || 'n/a'}; status: ${h.status}; description: ${h.description || 'n/a'}`
  )
  return `LISTING SEARCH: ${searched} Open listings that match (link buttons to each are added below your reply):\n${lines.join('\n')}`
}

/** Offline reply when no AI provider is configured. */
export const localListingReply = (hits: ListingHit[]) => {
  const lines = hits.map(
    (h, i) =>
      `${i + 1}. ${h.title} (${h.type}${h.color ? `, ${h.color}` : ''}${h.location ? `, ${h.location}` : ''}${h.dateEvent ? `, ${h.dateEvent}` : ''})`
  )
  return `I found ${hits.length === 1 ? 'a listing' : `${hits.length} listings`} that may match:\n${lines.join('\n')}\n\nOpen one below for full details. If it is yours, submit a claim from the item page and answer the ownership verification questions.`
}
