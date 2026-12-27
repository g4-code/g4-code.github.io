export type ShootingStat = {
  date: string
  attempts: number
  makes: number
  pending?: boolean
}

export type Player = {
  id: string
  name: string
  nickname: string
  age: number
  /** Optional URL in JSON for seed players. Uploaded photos live in localStorage. */
  avatarUrl: string | null
  stats: ShootingStat[]
}

// Accuracy is derived from the dated session records in stats.
