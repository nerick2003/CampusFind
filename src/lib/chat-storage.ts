/** sessionStorage key for the assistant conversation in the current browser tab. */
export const CHAT_STORAGE_KEY = 'campusfind.chat'

/** Removes the saved conversation (called on sign-out so the next user on a shared computer can't see it). */
export const clearStoredChat = () => {
  try {
    sessionStorage.removeItem(CHAT_STORAGE_KEY)
  } catch {
    // sessionStorage unavailable
  }
}
