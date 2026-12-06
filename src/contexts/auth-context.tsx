'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth'
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import { getClientAuth, getClientDb, isFirebaseConfigured } from '@/lib/firebase/client'
import { normalizeAuthEmail } from '@/lib/auth/normalize-email'
import type { AppUser, UserRole } from '@/types'


type AuthContextValue = {
  user: User | null
  profile: AppUser | null
  loading: boolean
  configured: boolean
  login: (email: string, password: string) => Promise<void>
  register: (
    name: string,
    email: string,
    password: string,
    role: Exclude<UserRole, 'admin'>
  ) => Promise<void>
  logout: () => Promise<void>
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

const mapProfile = (uid: string, data: Record<string, unknown>): AppUser => ({
  uid,
  name: String(data.name ?? ''),
  email: String(data.email ?? ''),
  role: (data.role as UserRole) ?? 'student',
  campusId: String(data.campusId ?? 'main'),
  createdAt: String(data.createdAt ?? new Date().toISOString()),
})

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<AppUser | null>(null)
  const [loading, setLoading] = useState(true)
  const configured = isFirebaseConfigured()

  const loadProfile = useCallback(async (firebaseUser: User) => {
    const snap = await getDoc(doc(getClientDb(), 'users', firebaseUser.uid))
    if (snap.exists()) {
      setProfile(mapProfile(firebaseUser.uid, snap.data() as Record<string, unknown>))
      return
    }
    setProfile(null)
  }, [])

  useEffect(() => {
    if (!configured) {
      setLoading(false)
      return
    }
    const unsub = onAuthStateChanged(getClientAuth(), async (nextUser) => {
      setUser(nextUser)
      if (nextUser) {
        await loadProfile(nextUser)
      } else {
        setProfile(null)
      }
      setLoading(false)
    })
    return () => unsub()
  }, [configured, loadProfile])

  const login = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(
      getClientAuth(),
      normalizeAuthEmail(email),
      password
    )
  }, [])

  const register = useCallback(
    async (
      name: string,
      email: string,
      password: string,
      role: Exclude<UserRole, 'admin'>
    ) => {
      const normalizedEmail = normalizeAuthEmail(email)
      const credential = await createUserWithEmailAndPassword(
        getClientAuth(),
        normalizedEmail,
        password
      )
      await updateProfile(credential.user, { displayName: name })
      const seedAdmin = process.env.NEXT_PUBLIC_ADMIN_SEED_EMAIL
      const resolvedRole: UserRole =
        seedAdmin && normalizedEmail === seedAdmin.toLowerCase()
          ? 'admin'
          : role
      const createdAt = new Date().toISOString()
      await setDoc(doc(getClientDb(), 'users', credential.user.uid), {
        name,
        email: normalizedEmail,
        role: resolvedRole,
        campusId: 'main',
        createdAt,
        createdAtServer: serverTimestamp(),
      })
      setProfile({
        uid: credential.user.uid,
        name,
        email: normalizedEmail,
        role: resolvedRole,
        campusId: 'main',
        createdAt,
      })
    },
    []
  )


  const logout = useCallback(async () => {
    await signOut(getClientAuth())
    setProfile(null)
  }, [])

  const refreshProfile = useCallback(async () => {
    if (user) await loadProfile(user)
  }, [loadProfile, user])

  const value = useMemo(
    () => ({
      user,
      profile,
      loading,
      configured,
      login,
      register,
      logout,
      refreshProfile,
    }),
    [user, profile, loading, configured, login, register, logout, refreshProfile]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return ctx
}
