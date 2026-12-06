'use client'

import { getClientAuth } from '@/lib/firebase/client'

export const getIdToken = async () => {
  const user = getClientAuth().currentUser
  if (!user) return null
  return user.getIdToken()
}

export const authHeaders = async () => {
  const token = await getIdToken()
  if (!token) {
    throw new Error('You must be signed in')
  }
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  }
}
