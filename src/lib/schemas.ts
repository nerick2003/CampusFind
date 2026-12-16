import { z } from 'zod'
import { normalizeAuthEmail } from '@/lib/auth/normalize-email'

export const userRoleSchema = z.enum(['student', 'staff', 'admin'])

export const itemCategorySchema = z.enum([
  'electronics',
  'bags',
  'clothing',
  'documents',
  'keys',
  'accessories',
  'other',
])

export const itemTypeSchema = z.enum(['lost', 'found'])

const authEmailSchema = z
  .string()
  .min(3)
  .transform(normalizeAuthEmail)
  .pipe(z.string().email())

export const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: authEmailSchema,
  password: z.string().min(6).max(128),
  role: z.enum(['student', 'staff']),
})

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
})

export const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password'),
    newPassword: z.string().min(6, 'New password must be at least 6 characters').max(128),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: 'New password must be different from the current one',
    path: ['newPassword'],
  })

export const loginSchema = z.object({
  email: authEmailSchema,
  password: z.string().min(6).max(128),
})


export const itemReportSchema = z.object({
  type: itemTypeSchema,
  title: z.string().min(2).max(120),
  category: itemCategorySchema,
  description: z.string().min(10).max(2000),
  color: z.string().min(2).max(40),
  location: z.string().min(2).max(120),
  dateEvent: z.string().min(4),
  identifyingMarks: z.string().max(1000).optional().default(''),
  storageLocation: z.string().max(200).optional().nullable(),
  photoUrl: z.string().url().nullable().optional(),
})

export const claimSchema = z.object({
  itemId: z.string().min(1),
  verificationAnswers: z.string().min(10).max(2000),
})

export const claimDecisionSchema = z.object({
  claimId: z.string().min(1),
  decision: z.enum(['approved', 'rejected']),
  adminNotes: z.string().max(1000).optional().default(''),
})

export const CHAT_MAX_IMAGES = 3
// ~1.5 MB of base64 per image (images are downscaled client-side before upload)
export const CHAT_MAX_IMAGE_CHARS = 2_000_000
/** Most recent turns the browser sends as conversation context */
export const CHAT_MAX_HISTORY = 20
export const CHAT_MAX_HISTORY_CHARS = 4000

export const chatRequestSchema = z
  .object({
    sessionId: z.string().optional().nullable(),
    message: z.string().max(2000).default(''),
    images: z
      .array(
        z
          .string()
          .max(CHAT_MAX_IMAGE_CHARS, 'Image is too large')
          .regex(/^data:image\/(png|jpe?g|webp|gif);base64,/, 'Unsupported image format')
      )
      .max(CHAT_MAX_IMAGES, `You can attach up to ${CHAT_MAX_IMAGES} images`)
      .default([]),
    /** Recent text-only turns from the browser, used when the server has no stored session. */
    history: z
      .array(
        z.object({
          role: z.enum(['user', 'assistant']),
          content: z.string().max(CHAT_MAX_HISTORY_CHARS),
          imageCount: z.number().int().min(0).max(CHAT_MAX_IMAGES).optional(),
          /** What the server searched listings for on this turn, so follow-ups can refine it. */
          searchQuery: z.string().max(200).optional(),
        })
      )
      .max(CHAT_MAX_HISTORY)
      .default([]),
  })
  .refine((data) => data.message.trim().length > 0 || data.images.length > 0, {
    message: 'Send a message or attach an image',
  })

export const suggestMatchesSchema = z.object({
  itemId: z.string().min(1),
})
