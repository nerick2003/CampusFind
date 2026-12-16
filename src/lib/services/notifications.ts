'use client'

import {
  addDoc,
  collection,
  doc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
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

/**
 * Notifications other than admin decisions must match firestore.rules exactly: a fixed doc id
 * (one per claim / item pair) and fixed message text, so users can't send arbitrary messages.
 */
export const createNotification = async (input: {
  userId: string
  type: string
  message: string
  relatedId?: string | null
  candidateItemId?: string
}) => {
  const now = new Date().toISOString()
  const data: Record<string, unknown> = {
    ...input,
    relatedId: input.relatedId ?? null,
    read: false,
    createdAt: now,
    createdAtServer: serverTimestamp(),
  }
  if (input.candidateItemId === undefined) delete data.candidateItemId

  const notifications = collection(getClientDb(), 'notifications')
  if (input.type === 'claim' && input.relatedId) {
    await setDoc(doc(notifications, `claim_${input.relatedId}`), data)
  } else if (input.type === 'match' && input.relatedId && input.candidateItemId) {
    await setDoc(doc(notifications, `match_${input.relatedId}_${input.candidateItemId}`), data)
  } else {
    await addDoc(notifications, data)
  }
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

/** Live listener for a user's notifications, newest first. Returns an unsubscribe fn. */
export const subscribeNotifications = (
  userId: string,
  onChange: (items: AppNotification[]) => void,
  onError?: (error: Error) => void
) =>
  onSnapshot(
    query(collection(getClientDb(), 'notifications'), where('userId', '==', userId)),
    (snap) => {
      onChange(
        snap.docs
          .map((d) => mapNotification(d.id, d.data() as Record<string, unknown>))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      )
    },
    (error) => onError?.(error)
  )

export const markAllNotificationsRead = async (ids: string[]) => {
  if (ids.length === 0) return
  const db = getClientDb()
  const batch = writeBatch(db)
  ids.forEach((id) => batch.update(doc(db, 'notifications', id), { read: true }))
  await batch.commit()
}

/** Where clicking a notification should take the user. */
export const notificationHref = (n: AppNotification) => {
  if (n.type === 'match' && n.relatedId) return `/items/${n.relatedId}`
  if (n.type === 'claim' || n.type === 'claim_decision') return '/claims'
  return '/notifications'
}
