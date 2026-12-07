export type AssistantLink = {
  href: string
  label: string
}

export type CampusAssistantResult = {
  reply: string
  links: AssistantLink[]
}

const LINKS = {
  lost: { href: '/items/lost/new', label: 'Report Lost' },
  found: { href: '/items/found/new', label: 'Report Found' },
  search: { href: '/search', label: 'Search listings' },
  claims: { href: '/claims', label: 'My Claims' },
  dashboard: { href: '/dashboard', label: 'Dashboard' },
} as const

const includesAny = (text: string, keywords: string[]) =>
  keywords.some((keyword) => text.includes(keyword))

/**
 * Built-in campus lost-and-found assistant (no external API required).
 * Routes user messages to practical CampusFind guidance and deep links.
 */
export const campusAssistant = (
  message: string,
  options: { imageCount?: number } = {}
): CampusAssistantResult => {
  const text = message.trim().toLowerCase()
  const imageCount = options.imageCount ?? 0

  if (imageCount > 0) {
    const base = text ? campusAssistant(message) : null
    const thanks = imageCount === 1 ? 'Thanks for the photo!' : `Thanks for the ${imageCount} photos!`
    return {
      reply: `${thanks} I can't analyze images in offline mode, but photos make reports much easier to match. If you found this item, open Report Found and attach the photo with where and when you found it. If it's something you lost, open Report Lost and add the photo with a public description—keep serial numbers or unique marks in the private details field.${
        base ? `\n\n${base.reply}` : ''
      }`,
      links: base?.links ?? [LINKS.found, LINKS.lost, LINKS.search],
    }
  }

  if (!text) {
    return {
      reply:
        'Ask me about reporting lost or found items, searching listings, claims, or ownership verification.',
      links: [LINKS.lost, LINKS.found, LINKS.search],
    }
  }

  if (includesAny(text, ['hello', 'hi', 'hey', 'good morning', 'good afternoon'])) {
    return {
      reply:
        'Hi! I am the CampusFind campus assistant. I can help you report items, search listings, understand matches, and prepare a claim. Workflow: Report → Match → Claim → Verify Ownership → Admin Approval → Return.',
      links: [LINKS.lost, LINKS.found, LINKS.search],
    }
  }

  if (includesAny(text, ['lost', 'missing', 'misplaced', 'left behind'])) {
    return {
      reply:
        'To report something you lost: open Report Lost, add category, color, location, date, and a clear public description. Keep unique marks (serial numbers, stickers, engravings) in the private identifying details field so admins can verify ownership later. After you submit, check Search and your item page for potential matches.',
      links: [LINKS.lost, LINKS.search, LINKS.claims],
    }
  }

  if (includesAny(text, ['found', 'picked up', 'turned in', 'turn in'])) {
    return {
      reply:
        'To report something you found: open Report Found with where and when you found it, category, color, and a public description. Withhold sensitive identifying details from the public listing so only a true owner can prove the item. Staff or admins handle release after a verified claim.',
      links: [LINKS.found, LINKS.search],
    }
  }

  if (includesAny(text, ['search', 'browse', 'look for', 'find listing', 'findings'])) {
    return {
      reply:
        'Use Search to filter lost and found listings by type, category, status, and keywords. Open an item for full details and any suggested matches. If you recognize your item, start a claim from the item page with ownership verification answers.',
      links: [LINKS.search, LINKS.claims],
    }
  }

  if (includesAny(text, ['claim', 'reclaim', 'retrieve', 'get it back', 'pick up'])) {
    return {
      reply:
        'To claim an item: open the listing, submit a claim, and answer ownership verification questions (unique marks, contents, where/when you lost it). Track status under My Claims. Release only happens after admin approval—CampusFind never auto-releases items or asks for payment.',
      links: [LINKS.claims, LINKS.search],
    }
  }

  if (includesAny(text, ['match', 'similar', 'potential', 'suggest'])) {
    return {
      reply:
        'CampusFind suggests potential matches using category, color, location keywords, date window, and description overlap. After you report an item, check its detail page for match cards. A match is a lead only—you still need to claim and pass ownership verification before admin release.',
      links: [LINKS.search, LINKS.dashboard],
    }
  }

  if (includesAny(text, ['verify', 'verification', 'proof', 'serial', 'ownership', 'identify', 'unique'])) {
    return {
      reply:
        'Ownership verification uses details only the true owner should know: serial numbers, stickers, engravings, contents of a bag/wallet, or exact loss circumstances. Put those in private identifying details when reporting, and repeat them in your claim answers. Public listings should stay general so others cannot fake a claim.',
      links: [LINKS.claims, LINKS.lost],
    }
  }

  if (includesAny(text, ['admin', 'approve', 'approval', 'reject', 'release', 'staff'])) {
    return {
      reply:
        'After you claim, an admin reviews your verification answers. They may approve (item ready for campus lost-and-found release) or reject (you can add more proof or contact staff). CampusFind does not invent campus policies—if something is unclear, contact campus lost-and-found staff.',
      links: [LINKS.claims, LINKS.dashboard],
    }
  }

  if (includesAny(text, ['help', 'how', 'workflow', 'steps', 'what can', 'guide'])) {
    return {
      reply:
        'CampusFind workflow: 1) Report lost or found, 2) Review potential matches, 3) Submit a claim with verification answers, 4) Admin verifies ownership, 5) Approved items are released by campus lost-and-found. Ask me about any step, or use the links below.',
      links: [LINKS.lost, LINKS.found, LINKS.search, LINKS.claims],
    }
  }

  return {
    reply:
      'I can help with reporting lost or found items, searching listings, understanding matches, preparing verification answers, and explaining claims and admin approval. Workflow: Report → Match → Claim → Verify Ownership → Admin Approval → Return. If you need a campus-specific policy, contact lost-and-found staff.',
    links: [LINKS.lost, LINKS.found, LINKS.search, LINKS.claims],
  }
}
