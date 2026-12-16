// Server-only module: never import this from a client component (it reads ANTHROPIC_API_KEY).
import Anthropic from '@anthropic-ai/sdk'
import type { ChatInput, JsonInput } from './types'

/** Paid model. Override with ANTHROPIC_MODEL (e.g. claude-haiku-5-5 for lower cost). */
export const CLAUDE_MODEL = process.env.ANTHROPIC_MODEL || 'claude-opus-5-5'

/** Server-side refusal fallback (beta): re-runs a declined request on a default fallback model. */
const FALLBACK_BETA = 'server-side-fallback-2026-07-01' as const

export const isClaudeConfigured = () => Boolean(process.env.ANTHROPIC_API_KEY)

/** Thrown when Claude declines a request on safety grounds. */
export class ClaudeRefusalError extends Error {}

let client: Anthropic | null = null

const getClaude = () => {
  if (!client) {
    client = new Anthropic({ timeout: 60_000, maxRetries: 2 })
  }
  return client
}

type ImageMediaType = 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif'

const dataUrlToImageBlock = (dataUrl: string): Anthropic.Beta.BetaImageBlockParam => {
  const match = /^data:image\/(png|jpe?g|webp|gif);base64,(.+)$/.exec(dataUrl)
  if (!match) throw new Error('Unsupported image format')
  const subtype = match[1] === 'jpg' ? 'jpeg' : match[1]
  return {
    type: 'image',
    source: { type: 'base64', media_type: `image/${subtype}` as ImageMediaType, data: match[2] },
  }
}

const responseText = (response: Anthropic.Beta.BetaMessage) => {
  if (response.stop_reason === 'refusal') throw new ClaudeRefusalError('Request declined')
  return (
    response.content
      .filter((block): block is Anthropic.Beta.BetaTextBlock => block.type === 'text')
      .map((block) => block.text)
      .join('')
      .trim() || null
  )
}

export const logClaudeError = (scope: string, error: unknown) => {
  if (error instanceof Anthropic.APIError) {
    console.error(`[${scope}] Claude API error ${error.status}:`, error.message)
  } else {
    console.error(`[${scope}] Claude request failed:`, error)
  }
}

export const claudeChat = async ({ system, history, userText, images }: ChatInput) => {
  const response = await getClaude().beta.messages.create({
    model: CLAUDE_MODEL,
    max_tokens: 4096,
    betas: [FALLBACK_BETA],
    fallbacks: 'default',
    output_config: { effort: 'low' },
    system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
    messages: [
      ...history,
      {
        role: 'user',
        content: [...images.map(dataUrlToImageBlock), { type: 'text', text: userText }],
      },
    ],
  })
  return responseText(response)
}

export const claudeJson = async ({ system, user, jsonSchema, images = [] }: JsonInput) => {
  const response = await getClaude().beta.messages.create({
    model: CLAUDE_MODEL,
    max_tokens: 4096,
    betas: [FALLBACK_BETA],
    fallbacks: 'default',
    output_config: { effort: 'low', format: { type: 'json_schema', schema: jsonSchema } },
    system,
    messages: [
      {
        role: 'user',
        content: images.length
          ? [...images.map(dataUrlToImageBlock), { type: 'text', text: user }]
          : user,
      },
    ],
  })
  return responseText(response)
}
