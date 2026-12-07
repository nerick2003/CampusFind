export type UserRole = 'student' | 'staff' | 'admin'

export type ItemType = 'lost' | 'found'

export type ItemStatus =
  | 'lost'
  | 'found'
  | 'matching'
  | 'claim_pending'
  | 'under_verification'
  | 'returned'
  | 'unclaimed'
  | 'archived'

export type MatchSource = 'rule' | 'ai'

export type MatchStatus = 'suggested' | 'confirmed' | 'dismissed'

export type ClaimStatus = 'pending' | 'approved' | 'rejected'

export type ItemCategory =
  | 'electronics'
  | 'bags'
  | 'clothing'
  | 'documents'
  | 'keys'
  | 'accessories'
  | 'other'

export type AppUser = {
  uid: string
  name: string
  email: string
  role: UserRole
  campusId: string
  createdAt: string
}

export type LostFoundItem = {
  id: string
  type: ItemType
  title: string
  category: ItemCategory
  description: string
  color: string
  location: string
  dateEvent: string
  identifyingMarks: string
  photoUrl: string | null
  status: ItemStatus
  reporterId: string
  reporterName: string
  storageLocation: string | null
  createdAt: string
  updatedAt: string
}

export type ItemMatch = {
  id: string
  lostItemId: string
  foundItemId: string
  score: number
  source: MatchSource
  rationale: string
  status: MatchStatus
  createdAt: string
}

export type Claim = {
  id: string
  itemId: string
  claimantId: string
  claimantName: string
  verificationAnswers: string
  status: ClaimStatus
  adminNotes: string
  createdAt: string
  updatedAt: string
}

export type AppNotification = {
  id: string
  userId: string
  type: string
  message: string
  read: boolean
  relatedId: string | null
  createdAt: string
}

export type ChatMessage = {
  role: 'user' | 'assistant' | 'system'
  content: string
  createdAt: string
  imageCount?: number
}

export type ChatSession = {
  id: string
  userId: string
  messages: ChatMessage[]
  createdAt: string
  updatedAt: string
}
