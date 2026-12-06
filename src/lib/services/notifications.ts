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
import type { AppNotification } from '@/types'

const mapNotification = (
  id: string,
  data: Record<string, unknown>
): AppNotification => ({
  id,
  userId: String(data.userId ?? ''),
  type: String(data.type ?? ''),
  message: String(data.message ?? ''),
  read: Boolean(data.read),
  relatedId: (data.relatedId as string | null) ?? null,
  createdAt: String(data.createdAt ?? ''),
})

export const createNotification = async (input: {
  userId: string
  type: string
  message: string
  relatedId?: string | null
}) => {
  const now = new Date().toISOString()
  await addDoc(collection(getClientDb(), 'notifications'), {
    ...input,
    relatedId: input.relatedId ?? null,
    read: false,
    createdAt: now,
    createdAtServer: serverTimestamp(),
  })
}

export const listNotifications = async (userId: string) => {
  const snap = await getDocs(
    query(collection(getClientDb(), 'notifications'), where('userId', '==', userId))
  )
  return snap.docs
    .map((d) => mapNotification(d.id, d.data() as Record<string, unknown>))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export const markNotificationRead = async (id: string) => {
  await updateDoc(doc(getClientDb(), 'notifications', id), { read: true })
}
