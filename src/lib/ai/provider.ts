// Server-only module: picks which AI service CampusFind uses.
//
// AI_PROVIDER=gemini | claude   (optional)
// If unset: Gemini when GEMINI_API_KEY is set, otherwise Claude when ANTHROPIC_API_KEY is set,
// otherwise no AI (callers fall back to the built-in campus assistant / rule-based matching).
import { z } from 'zod'
import { claudeChat, claudeJson, isClaudeConfigured, logClaudeError } from './claude'
import { geminiChat, geminiJson, isGeminiConfigured, logGeminiError } from './gemini'
import type { ChatInput } from './types'

export type AiProvider = 'gemini' | 'claude'

export const getAiProvider = (): AiProvider | null => {
  const wanted = process.env.AI_PROVIDER?.trim().toLowerCase()
  if (wanted === 'gemini') return isGeminiConfigured() ? 'gemini' : null
  if (wanted === 'claude') return isClaudeConfigured() ? 'claude' : null
  if (isGeminiConfigured()) return 'gemini'
  if (isClaudeConfigured()) return 'claude'
  return null
}

export const logAiError = (scope: string, error: unknown) => {
  if (getAiProvider() === 'claude') logClaudeError(scope, error)
  else logGeminiError(scope, error)
}

/** Chat reply text, or null if no provider is configured or it returned nothing. Throws on API errors. */
export const aiChat = async (input: ChatInput): Promise<string | null> => {
  const provider = getAiProvider()
  if (provider === 'gemini') return geminiChat(input)
  if (provider === 'claude') return claudeChat(input)
  return null
}

/** Structured JSON output validated against `schema`, or null if no provider is configured. */
export const aiJson = async <T extends z.ZodType>(input: {
  system: string
  user: string
  schema: T
  images?: string[]
}): Promise<z.infer<T> | null> => {
  const provider = getAiProvider()
  if (!provider) return null

  const jsonSchema = z.toJSONSchema(input.schema) as Record<string, unknown>
  delete jsonSchema.$schema
  const request = { system: input.system, user: input.user, jsonSchema, images: input.images }

  const raw = provider === 'gemini' ? await geminiJson(request) : await claudeJson(request)
  if (!raw) return null
  return input.schema.parse(JSON.parse(raw))
}
