'use client'

import {
  addDoc,
  collection,
  getDocs,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore'
import { getClientDb } from '@/lib/firebase/client'
import type { ItemMatch, MatchSource, MatchStatus } from '@/types'

const mapMatch = (id: string, data: Record<string, unknown>): ItemMatch => ({
  id,
  lostItemId: String(data.lostItemId ?? ''),
  foundItemId: String(data.foundItemId ?? ''),
  score: Number(data.score ?? 0),
  source: data.source as MatchSource,
  rationale: String(data.rationale ?? ''),
  status: (data.status as MatchStatus) ?? 'suggested',
  createdAt: String(data.createdAt ?? ''),
})

export const saveMatch = async (input: {
  lostItemId: string
  foundItemId: string
  score: number
  source: MatchSource
  rationale: string
}) => {
  const existing = await getDocs(
    query(
      collection(getClientDb(), 'matches'),
      where('lostItemId', '==', input.lostItemId),
      where('foundItemId', '==', input.foundItemId),
      where('source', '==', input.source)
    )
  )
  if (!existing.empty) {
    return existing.docs[0].id
  }
  const now = new Date().toISOString()
  const ref = await addDoc(collection(getClientDb(), 'matches'), {
    ...input,
    status: 'suggested',
    createdAt: now,
    createdAtServer: serverTimestamp(),
  })
  return ref.id
}

export const listMatchesForItem = async (itemId: string) => {
  const [asLost, asFound] = await Promise.all([
    getDocs(query(collection(getClientDb(), 'matches'), where('lostItemId', '==', itemId))),
    getDocs(query(collection(getClientDb(), 'matches'), where('foundItemId', '==', itemId))),
  ])
  const all = [...asLost.docs, ...asFound.docs].map((d) =>
    mapMatch(d.id, d.data() as Record<string, unknown>)
  )
  const seen = new Set<string>()
  return all.filter((m) => {
    if (seen.has(m.id)) return false
    seen.add(m.id)
    return true
  })
}

export const listAllMatches = async () => {
  const snap = await getDocs(collection(getClientDb(), 'matches'))
  return snap.docs
    .map((d) => mapMatch(d.id, d.data() as Record<string, unknown>))
    .sort((a, b) => b.score - a.score)
}
