export type Player = {
  id: string
  name: string
  nickname: string
  age: number
  type: 'admin' | 'player'
  /** Optional URL in JSON for seed players. Uploaded photos live in localStorage. */
  avatarUrl: string | null
  stats: {
    /** 3PT attempts (training/session aggregate for the POC). */
    attempts: number
    makes: number
  }
}

// Derived in the UI (do not store unless you prefer):
// accuracyPercent = attempts > 0 ? (makes / attempts) * 100 : 0
// More fields can extend `stats` later without changing the seed shape.
