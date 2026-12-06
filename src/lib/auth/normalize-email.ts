const AUTH_DOMAIN = 'campusfind.app'

/**
 * Accepts either a full email or a username (e.g. nerick69 → nerick69@campusfind.app).
 */
export const normalizeAuthEmail = (value: string) => {
  const trimmed = value.trim().toLowerCase()
  if (!trimmed) return trimmed
  if (trimmed.includes('@')) return trimmed
  return `${trimmed}@${AUTH_DOMAIN}`
}

export const ADMIN_USERNAME = 'nerick69'
export const ADMIN_EMAIL = `${ADMIN_USERNAME}@${AUTH_DOMAIN}`
