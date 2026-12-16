export type ChatTurn = { role: 'user' | 'assistant'; content: string }

export type ChatInput = {
  system: string
  /** Prior turns, oldest first, starting with a user turn. */
  history: ChatTurn[]
  userText: string
  /** `data:image/...;base64,...` URLs */
  images: string[]
}

export type JsonInput = {
  system: string
  user: string
  jsonSchema: Record<string, unknown>
  /** Optional `data:image/...;base64,...` URLs sent with the user text. */
  images?: string[]
}
