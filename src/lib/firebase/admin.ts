import { cert, getApps, initializeApp, type App } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

let adminApp: App | null = null

const getPrivateKey = () => {
  const key = process.env.FIREBASE_ADMIN_PRIVATE_KEY
  if (!key) return null
  return key.replace(/\\n/g, '\n')
}

export const isAdminConfigured = () =>
  Boolean(
    process.env.FIREBASE_ADMIN_PROJECT_ID &&
      process.env.FIREBASE_ADMIN_CLIENT_EMAIL &&
      process.env.FIREBASE_ADMIN_PRIVATE_KEY
  )

export const getAdminApp = () => {
  if (!isAdminConfigured()) {
    throw new Error('Firebase Admin env vars are missing.')
  }
  if (!adminApp) {
    if (getApps().length) {
      adminApp = getApps()[0]
    } else {
      adminApp = initializeApp({
        credential: cert({
          projectId: process.env.FIREBASE_ADMIN_PROJECT_ID,
          clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
          privateKey: getPrivateKey() ?? undefined,
        }),
      })
    }
  }
  return adminApp
}

export const getAdminAuth = () => getAuth(getAdminApp())

export const getAdminDb = () => getFirestore(getAdminApp())

export const verifyIdToken = async (authorizationHeader: string | null) => {
  if (!authorizationHeader?.startsWith('Bearer ')) {
    return null
  }
  const token = authorizationHeader.slice('Bearer '.length).trim()
  if (!token) return null
  try {
    return await getAdminAuth().verifyIdToken(token)
  } catch {
    return null
  }
}
