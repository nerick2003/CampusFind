'use client'

import {
  addDoc,
  collection,
  doc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore'
import { getClientDb } from '@/lib/firebase/client'
import type { Claim, ClaimStatus } from '@/types'

const mapClaim = (id: string, data: Record<string, unknown>): Claim => ({
  id,
  itemId: String(data.itemId ?? ''),
  claimantId: String(data.claimantId ?? ''),
  claimantName: String(data.claimantName ?? ''),
  verificationAnswers: String(data.verificationAnswers ?? ''),
  status: data.status as ClaimStatus,
  adminNotes: String(data.adminNotes ?? ''),
  createdAt: String(data.createdAt ?? ''),
  updatedAt: String(data.updatedAt ?? ''),
})

export const createClaim = async (input: {
  itemId: string
  claimantId: string
  claimantName: string
  verificationAnswers: string
}) => {
  const now = new Date().toISOString()
  const ref = await addDoc(collection(getClientDb(), 'claims'), {
    ...input,
    status: 'pending',
    adminNotes: '',
    createdAt: now,
    updatedAt: now,
    createdAtServer: serverTimestamp(),
  })
  return ref.id
}

export const listClaimsForUser = async (userId: string) => {
  const snap = await getDocs(
    query(collection(getClientDb(), 'claims'), where('claimantId', '==', userId))
  )
  return snap.docs
    .map((d) => mapClaim(d.id, d.data() as Record<string, unknown>))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export const listPendingClaims = async () => {
  const snap = await getDocs(
    query(collection(getClientDb(), 'claims'), where('status', '==', 'pending'))
  )
  return snap.docs
    .map((d) => mapClaim(d.id, d.data() as Record<string, unknown>))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export const listAllClaims = async () => {
  const snap = await getDocs(collection(getClientDb(), 'claims'))
  return snap.docs
    .map((d) => mapClaim(d.id, d.data() as Record<string, unknown>))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export const updateClaimDecision = async (
  claimId: string,
  status: Exclude<ClaimStatus, 'pending'>,
  adminNotes: string
) => {
  await updateDoc(doc(getClientDb(), 'claims', claimId), {
    status,
    adminNotes,
    updatedAt: new Date().toISOString(),
  })
}
