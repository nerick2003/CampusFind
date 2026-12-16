// Server-only module: never import this from a client component (it reads GEMINI_API_KEY).
import { ApiError, GoogleGenAI, type Content, type Part } from '@google/genai'
import type { ChatInput, JsonInput } from './types'

/** Free-tier model with image input. Override with GEMINI_MODEL. */
export const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite'

export const isGeminiConfigured = () => Boolean(process.env.GEMINI_API_KEY)

let client: GoogleGenAI | null = null

const getGemini = () => {
  if (!client) {
    client = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { timeout: 60_000 },
    })
  }
  return client
}

/** Converts a `data:image/...;base64,...` URL into a Gemini inline image part. */
const dataUrlToPart = (dataUrl: string): Part => {
  const match = /^data:image\/(png|jpe?g|webp|gif);base64,(.+)$/.exec(dataUrl)
  if (!match) throw new Error('Unsupported image format')
  const subtype = match[1] === 'jpg' ? 'jpeg' : match[1]
  return { inlineData: { mimeType: `image/${subtype}`, data: match[2] } }
}

export const logGeminiError = (scope: string, error: unknown) => {
  if (error instanceof ApiError) {
    // 429 = free-tier rate limit reached
    console.error(`[${scope}] Gemini API error ${error.status}:`, error.message)
  } else {
    console.error(`[${scope}] Gemini request failed:`, error)
  }
}

/** Returns the reply text, or null when Gemini blocked or returned nothing. */
export const geminiChat = async ({ system, history, userText, images }: ChatInput) => {
  const contents: Content[] = [
    ...history.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    })),
    { role: 'user', parts: [...images.map(dataUrlToPart), { text: userText }] },
  ]

  const response = await getGemini().models.generateContent({
    model: GEMINI_MODEL,
    contents,
    config: { systemInstruction: system, maxOutputTokens: 2048 },
  })

  return response.text?.trim() || null
}

/** Returns raw JSON text matching `jsonSchema`, or null. */
export const geminiJson = async ({ system, user, jsonSchema, images = [] }: JsonInput) => {
  const response = await getGemini().models.generateContent({
    model: GEMINI_MODEL,
    contents: images.length
      ? [{ role: 'user', parts: [...images.map(dataUrlToPart), { text: user }] }]
      : user,
    config: {
      systemInstruction: system,
      responseMimeType: 'application/json',
      responseJsonSchema: jsonSchema,
      maxOutputTokens: 4096,
    },
  })

  return response.text?.trim() || null
}
