/** Demo passcode. POC only — not production auth. */
export const PASSCODE = 'chidoone'

export const UNLOCK_KEY = 'ligabb_unlocked'

export function isUnlocked(): boolean {
  try {
    return sessionStorage.getItem(UNLOCK_KEY) === 'true'
  } catch {
    return false
  }
}

export function unlockWithPasscode(code: string): boolean {
  if (code.trim() !== PASSCODE) return false
  sessionStorage.setItem(UNLOCK_KEY, 'true')
  return true
}
