import { FirebaseError } from 'firebase/app'
import { ZodError } from 'zod'

export type AuthErrorInfo = {
  title: string
  message: string
}

const FIELD_LABELS: Record<string, string> = {
  name: 'Full name',
  email: 'Email or username',
  password: 'Password',
  role: 'Role',
}

/** Turns Firebase / Zod / unknown errors into a short title + friendly message. */
export function describeAuthError(
  err: unknown,
  fallbackTitle = 'Something went wrong',
): AuthErrorInfo {
  if (err instanceof ZodError) {
    const issue = err.issues[0]
    const field = FIELD_LABELS[String(issue?.path[0] ?? '')] ?? 'This field'
    return {
      title: 'Check your details',
      message: issue ? `${field}: ${issue.message}` : 'Some fields are invalid.',
    }
  }

  if (err instanceof FirebaseError) {
    switch (err.code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
      case 'auth/invalid-email':
        return {
          title: "That didn't match",
          message: 'The email/username or password is incorrect. Double-check and try again.',
        }
      case 'auth/user-disabled':
        return {
          title: 'Account disabled',
          message: 'This account has been disabled. Contact a campus admin for help.',
        }
      case 'auth/too-many-requests':
        return {
          title: 'Slow down a sec',
          message: 'Too many attempts. Wait a moment before trying again.',
        }
      case 'auth/email-already-in-use':
        return {
          title: 'Already registered',
          message: 'An account with this email or username already exists. Try signing in instead.',
        }
      case 'auth/weak-password':
        return {
          title: 'Password too weak',
          message: 'Use at least 6 characters, ideally mixing letters and numbers.',
        }
      case 'auth/network-request-failed':
        return {
          title: "You're offline",
          message: "We couldn't reach the server. Check your connection and try again.",
        }
      default:
        return {
          title: fallbackTitle,
          message: 'An unexpected error occurred. Please try again in a moment.',
        }
    }
  }

  return {
    title: fallbackTitle,
    message: err instanceof Error ? err.message : 'Please try again in a moment.',
  }
}
