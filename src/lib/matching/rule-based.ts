import type { LostFoundItem } from '@/types'

/** Minimum rule-based score for a pair to be saved as a potential match. */
export const MATCH_THRESHOLD = 0.55

/** A found item dated more than this many days before the loss cannot be the same item. */
const DATE_SLACK_DAYS = 1

// Words that carry no matching signal in titles/descriptions.
const STOPWORDS = new Set([
  'the', 'and', 'with', 'for', 'from', 'that', 'this', 'has', 'have', 'had', 'was', 'were',
  'are', 'its', 'his', 'her', 'their', 'our', 'your', 'you', 'mine', 'some', 'any', 'one',
  'near', 'inside', 'outside', 'around', 'left', 'lost', 'found', 'item', 'please', 'contact',
  'very', 'also', 'just', 'like', 'into', 'onto', 'over', 'under', 'about', 'there', 'here',
  'color', 'colour', 'brand', 'new', 'old', 'small', 'big', 'large', 'medium',
])

// Location words shared by many unrelated places on campus.
const GENERIC_PLACE = new Set([
  'building', 'bldg', 'room', 'floor', 'flr', 'hall', 'area', 'main', 'campus', 'wing',
  'level', 'lobby', 'side', 'near', 'beside', 'front', 'back', 'inside', 'outside', 'the',
  'and', 'old', 'new', 'east', 'west', 'north', 'south', 'ground', 'first', 'second',
  'third', 'fourth', '1st', '2nd', '3rd', '4th', '5th',
])

// Spelling variants and synonyms mapped to one canonical token.
const ALIASES: Record<string, string> = {
  gray: 'grey',
  gymnasium: 'gym',
  lib: 'library',
  caf: 'cafeteria',
  canteen: 'cafeteria',
  cr: 'restroom',
  comfort: 'restroom',
  toilet: 'restroom',
  washroom: 'restroom',
  bathroom: 'restroom',
  cellphone: 'phone',
  smartphone: 'phone',
  mobile: 'phone',
  iphone: 'phone',
  android: 'phone',
  earphones: 'earbuds',
  earphone: 'earbuds',
  airpods: 'earbuds',
  backpack: 'bag',
  knapsack: 'bag',
  tumbler: 'bottle',
  flask: 'bottle',
  transparent: 'clear',
}

const normalizeToken = (raw: string) => {
  let token = ALIASES[raw] ?? raw
  // light plural stemming: "keys" -> "key", "glasses" stays (ends in "ss")
  if (token.length > 3 && token.endsWith('s') && !token.endsWith('ss')) {
    token = token.slice(0, -1)
  }
  return ALIASES[token] ?? token
}

export const tokenize = (text: string, ignore: Set<string> = STOPWORDS) => {
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 1 && !ignore.has(token))
    .map(normalizeToken)
  return new Set(tokens)
}

const intersectionSize = (a: Set<string>, b: Set<string>) => {
  let count = 0
  for (const token of a) if (b.has(token)) count += 1
  return count
}

/** Dice coefficient: less harsh than Jaccard when one description is much longer. */
const dice = (a: Set<string>, b: Set<string>) =>
  a.size && b.size ? (2 * intersectionSize(a, b)) / (a.size + b.size) : 0

/** Share of the shorter set that appears in the longer one ("Library" vs "Main Library 2F"). */
const overlap = (a: Set<string>, b: Set<string>) =>
  a.size && b.size ? intersectionSize(a, b) / Math.min(a.size, b.size) : 0

const colorTokens = (color: string) =>
  new Set(
    color
      .toLowerCase()
      .split(/[^a-z]+/)
      .filter((t) => t.length > 1 && !['and', 'with', 'or'].includes(t))
      .map((t) => ALIASES[t] ?? t)
  )

const sameSet = (a: Set<string>, b: Set<string>) =>
  a.size > 0 && a.size === b.size && intersectionSize(a, b) === a.size

const toTime = (date: string) => {
  const time = new Date(date).getTime()
  return Number.isNaN(time) ? null : time
}

/** Days from the loss to the find (negative = found before it was lost), or null if unknown. */
const daysLostToFound = (lost: LostFoundItem, found: LostFoundItem) => {
  const lostTime = toTime(lost.dateEvent)
  const foundTime = toTime(found.dateEvent)
  if (lostTime === null || foundTime === null) return null
  return (foundTime - lostTime) / (1000 * 60 * 60 * 24)
}

/** False when the found date is clearly before the lost date, so they cannot be the same item. */
export const isDatePlausible = (lost: LostFoundItem, found: LostFoundItem) => {
  const gap = daysLostToFound(lost, found)
  return gap === null || gap >= -DATE_SLACK_DAYS
}

export type PairScore = {
  score: number
  rationale: string
  /** True only when the pair clears the threshold and has place or time evidence. */
  isMatch: boolean
}

export const scoreItemPair = (lost: LostFoundItem, found: LostFoundItem): PairScore => {
  if (!isDatePlausible(lost, found)) {
    return { score: 0, rationale: 'found before the reported loss date', isMatch: false }
  }

  let score = 0
  const reasons: string[] = []
  let placeOrTime = false

  if (lost.category === found.category) {
    score += 0.28
    reasons.push('same category')
  }

  const lostColors = colorTokens(lost.color)
  const foundColors = colorTokens(found.color)
  if (sameSet(lostColors, foundColors)) {
    score += 0.18
    reasons.push('same color')
  } else if (intersectionSize(lostColors, foundColors) > 0) {
    score += 0.1
    reasons.push('similar color')
  }

  const lostPlace = tokenize(lost.location, GENERIC_PLACE)
  const foundPlace = tokenize(found.location, GENERIC_PLACE)
  const exactPlace =
    lost.location.trim().toLowerCase() === found.location.trim().toLowerCase() ||
    sameSet(lostPlace, foundPlace)
  if (exactPlace) {
    score += 0.2
    reasons.push('same location')
    placeOrTime = true
  } else if (overlap(lostPlace, foundPlace) >= 0.5) {
    score += 0.12
    reasons.push('nearby location')
    placeOrTime = true
  }

  const gap = daysLostToFound(lost, found)
  if (gap !== null) {
    const days = Math.abs(gap)
    if (days <= 3) {
      score += 0.16
      reasons.push('dates within 3 days')
      placeOrTime = true
    } else if (days <= 7) {
      score += 0.1
      reasons.push('dates within a week')
      placeOrTime = true
    } else if (days <= 14) {
      score += 0.05
      reasons.push('dates within two weeks')
    }
  }

  const textScore = dice(
    tokenize(`${lost.title} ${lost.description}`),
    tokenize(`${found.title} ${found.description}`)
  )
  score += textScore * 0.25
  if (textScore >= 0.2) {
    reasons.push('description overlap')
  }

  const finalScore = Math.min(1, Number(score.toFixed(3)))
  return {
    score: finalScore,
    rationale: reasons.length ? reasons.join('; ') : 'weak similarity',
    // Category + color alone is too common (e.g. any black phone) to count as a match.
    isMatch: finalScore >= MATCH_THRESHOLD && placeOrTime,
  }
}

/** Scores `candidate` against `source`, putting the lost and found item in the right order. */
export const scoreAgainst = (source: LostFoundItem, candidate: LostFoundItem) => {
  const lost = source.type === 'lost' ? source : candidate
  const found = source.type === 'found' ? source : candidate
  return { lost, found, ...scoreItemPair(lost, found) }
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
      const result = scoreAgainst(source, candidate)
      return {
        lostItemId: result.lost.id,
        foundItemId: result.found.id,
        score: result.score,
        rationale: result.rationale,
        isMatch: result.isMatch,
        candidate,
      }
    })
    .filter((match) => match.isMatch)
    .sort((a, b) => b.score - a.score)
}
