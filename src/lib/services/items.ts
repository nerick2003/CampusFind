'use client'

import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore'
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage'
import { getClientDb, getClientStorage } from '@/lib/firebase/client'
import type { ItemCategory, ItemStatus, ItemType, LostFoundItem } from '@/types'

const mapItem = (id: string, data: Record<string, unknown>): LostFoundItem => ({
  id,
  type: data.type as ItemType,
  title: String(data.title ?? ''),
  category: data.category as ItemCategory,
  description: String(data.description ?? ''),
  color: String(data.color ?? ''),
  location: String(data.location ?? ''),
  dateEvent: String(data.dateEvent ?? ''),
  identifyingMarks: String(data.identifyingMarks ?? ''),
  photoUrl: (data.photoUrl as string | null) ?? null,
  status: data.status as ItemStatus,
  reporterId: String(data.reporterId ?? ''),
  reporterName: String(data.reporterName ?? ''),
  storageLocation: (data.storageLocation as string | null) ?? null,
  createdAt: String(data.createdAt ?? ''),
  updatedAt: String(data.updatedAt ?? ''),
})

export type CreateItemInput = {
  type: ItemType
  title: string
  category: ItemCategory
  description: string
  color: string
  location: string
  dateEvent: string
  identifyingMarks: string
  storageLocation?: string | null
  photoUrl?: string | null
  reporterId: string
  reporterName: string
}

// Private identifying details are kept in items/{id}/private/details, readable only by the
// reporter and admins (see firestore.rules). The public item doc never holds them.
const privateDetailsRef = (itemId: string) =>
  doc(getClientDb(), 'items', itemId, 'private', 'details')

export const createItem = async (input: CreateItemInput) => {
  const now = new Date().toISOString()
  const status: ItemStatus = input.type === 'lost' ? 'lost' : 'found'
  const { identifyingMarks, ...publicFields } = input
  const docRef = await addDoc(collection(getClientDb(), 'items'), {
    ...publicFields,
    storageLocation: input.storageLocation ?? null,
    photoUrl: input.photoUrl ?? null,
    status,
    createdAt: now,
    updatedAt: now,
    createdAtServer: serverTimestamp(),
  })
  if (identifyingMarks.trim()) {
    await setDoc(privateDetailsRef(docRef.id), { identifyingMarks, updatedAt: now })
  }
  return docRef.id
}

/** Only call for the item's reporter or an admin; anyone else is denied by the rules. */
export const getItemPrivateDetails = async (itemId: string) => {
  const snap = await getDoc(privateDetailsRef(itemId))
  return snap.exists() ? String(snap.data().identifyingMarks ?? '') : ''
}

export const uploadItemPhoto = async (uid: string, file: File) => {
  const path = `items/${uid}/${Date.now()}-${file.name}`
  const storageRef = ref(getClientStorage(), path)
  await uploadBytes(storageRef, file)
  return getDownloadURL(storageRef)
}

export const getItemById = async (id: string) => {
  const snap = await getDoc(doc(getClientDb(), 'items', id))
  if (!snap.exists()) return null
  return mapItem(snap.id, snap.data() as Record<string, unknown>)
}

export const listItems = async (filters?: {
  type?: ItemType
  category?: ItemCategory
  status?: ItemStatus
  reporterId?: string
  search?: string
}) => {
  let items: LostFoundItem[] = []

  if (filters?.reporterId) {
    const snap = await getDocs(
      query(collection(getClientDb(), 'items'), where('reporterId', '==', filters.reporterId))
    )
    items = snap.docs.map((d) => mapItem(d.id, d.data() as Record<string, unknown>))
  } else if (filters?.type) {
    const snap = await getDocs(
      query(collection(getClientDb(), 'items'), where('type', '==', filters.type))
    )
    items = snap.docs.map((d) => mapItem(d.id, d.data() as Record<string, unknown>))
  } else {
    const snap = await getDocs(
      query(collection(getClientDb(), 'items'), orderBy('createdAt', 'desc'))
    )
    items = snap.docs.map((d) => mapItem(d.id, d.data() as Record<string, unknown>))
  }

  if (filters?.category) {
    items = items.filter((item) => item.category === filters.category)
  }
  if (filters?.status) {
    items = items.filter((item) => item.status === filters.status)
  }
  if (filters?.search) {
    const q = filters.search.toLowerCase()
    items = items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        item.color.toLowerCase().includes(q)
    )
  }

  return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export const updateItemStatus = async (id: string, status: ItemStatus) => {
  await updateDoc(doc(getClientDb(), 'items', id), {
    status,
    updatedAt: new Date().toISOString(),
  })
}
