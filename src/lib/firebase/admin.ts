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
    const existing = getApps().find((app) => app.name === '[DEFAULT]')
    if (existing) {
      adminApp = existing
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

const TOKEN_VERIFIER_APP = 'campusfind-token-verifier'

/**
 * Auth instance able to verify Firebase ID tokens. Verification only needs the project ID
 * (tokens are checked against Google's public keys), so API routes can require sign-in even
 * when the service-account credentials are not configured.
 */
const getTokenVerifierAuth = () => {
  if (isAdminConfigured()) return getAdminAuth()
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
  if (!projectId) return null
  const existing = getApps().find((app) => app.name === TOKEN_VERIFIER_APP)
  return getAuth(existing ?? initializeApp({ projectId }, TOKEN_VERIFIER_APP))
}

export const verifyIdToken = async (authorizationHeader: string | null) => {
  if (!authorizationHeader?.startsWith('Bearer ')) {
    return null
  }
  const token = authorizationHeader.slice('Bearer '.length).trim()
  if (!token) return null
  const auth = getTokenVerifierAuth()
  if (!auth) return null
  try {
    return await auth.verifyIdToken(token)
  } catch {
    return null
  }
}
