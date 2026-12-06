import type { LostFoundItem } from '@/types'

const tokenize = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 2)

const jaccard = (a: string[], b: string[]) => {
  if (!a.length || !b.length) return 0
  const setA = new Set(a)
  const setB = new Set(b)
  let intersection = 0
  for (const token of setA) {
    if (setB.has(token)) intersection += 1
  }
  const union = new Set([...setA, ...setB]).size
  return union === 0 ? 0 : intersection / union
}

const daysBetween = (a: string, b: string) => {
  const ms = Math.abs(new Date(a).getTime() - new Date(b).getTime())
  return ms / (1000 * 60 * 60 * 24)
}

export const MATCH_THRESHOLD = 0.45

export const scoreItemPair = (lost: LostFoundItem, found: LostFoundItem) => {
  let score = 0
  const reasons: string[] = []

  if (lost.category === found.category) {
    score += 0.28
    reasons.push('same category')
  }

  if (lost.color.trim().toLowerCase() === found.color.trim().toLowerCase()) {
    score += 0.18
    reasons.push('same color')
  } else if (
    lost.color &&
    found.color &&
    (lost.color.toLowerCase().includes(found.color.toLowerCase()) ||
      found.color.toLowerCase().includes(lost.color.toLowerCase()))
  ) {
    score += 0.1
    reasons.push('similar color')
  }

  const lostLoc = lost.location.toLowerCase()
  const foundLoc = found.location.toLowerCase()
  if (lostLoc === foundLoc) {
    score += 0.2
    reasons.push('same location')
  } else {
    const locOverlap = jaccard(tokenize(lost.location), tokenize(found.location))
    if (locOverlap >= 0.3) {
      score += 0.12
      reasons.push('nearby location keywords')
    }
  }

  const dayGap = daysBetween(lost.dateEvent, found.dateEvent)
  if (dayGap <= 3) {
    score += 0.16
    reasons.push('dates within 3 days')
  } else if (dayGap <= 7) {
    score += 0.1
    reasons.push('dates within a week')
  } else if (dayGap <= 14) {
    score += 0.05
    reasons.push('dates within two weeks')
  }

  const textScore = jaccard(
    tokenize(`${lost.title} ${lost.description}`),
    tokenize(`${found.title} ${found.description}`)
  )
  score += textScore * 0.25
  if (textScore >= 0.2) {
    reasons.push('description overlap')
  }

  return {
    score: Math.min(1, Number(score.toFixed(3))),
    rationale: reasons.length ? reasons.join('; ') : 'weak similarity',
  }
}

export const findRuleMatches = (
  source: LostFoundItem,
  candidates: LostFoundItem[]
) => {
  const oppositeType = source.type === 'lost' ? 'found' : 'lost'
  return candidates
    .filter(
      (candidate) =>
        candidate.type === oppositeType &&
        candidate.id !== source.id &&
        !['returned', 'archived'].includes(candidate.status)
    )
    .map((candidate) => {
      const lost = source.type === 'lost' ? source : candidate
      const found = source.type === 'found' ? source : candidate
      const result = scoreItemPair(lost, found)
      return {
        lostItemId: lost.id,
        foundItemId: found.id,
        score: result.score,
        rationale: result.rationale,
        candidate,
      }
    })
    .filter((match) => match.score >= MATCH_THRESHOLD)
    .sort((a, b) => b.score - a.score)
}
