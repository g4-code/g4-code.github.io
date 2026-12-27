import type { ShootingStat } from '@/types/player.ts'

export const SHOOTING_SESSIONS_KEY = 'ligabb_shooting_sessions'

export type AttemptCount = 25 | 50 | 100

export type PlayerSessionResult = {
  makes: number
  pending: boolean
}

export type ShootingSession = {
  date: string
  attempts: AttemptCount
  results: Record<string, PlayerSessionResult>
}

function isShootingSession(value: unknown): value is ShootingSession {
  if (typeof value !== 'object' || value === null) return false
  const record = value as Record<string, unknown>
  if (
    typeof record.date !== 'string' ||
    (record.attempts !== 25 && record.attempts !== 50 && record.attempts !== 100) ||
    typeof record.results !== 'object' ||
    record.results === null ||
    Array.isArray(record.results)
  ) {
    return false
  }

  return Object.values(record.results).every((result) => {
    if (typeof result !== 'object' || result === null) return false
    const entry = result as Record<string, unknown>
    return Number.isInteger(entry.makes) && typeof entry.pending === 'boolean'
  })
}

export function loadShootingSessions(): ShootingSession[] {
  try {
    const raw = localStorage.getItem(SHOOTING_SESSIONS_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter(isShootingSession) : []
  } catch {
    return []
  }
}

export function saveShootingSession(session: ShootingSession): void {
  const sessions = loadShootingSessions().filter((item) => item.date !== session.date)
  sessions.push(session)
  localStorage.setItem(SHOOTING_SESSIONS_KEY, JSON.stringify(sessions))
}

export function pendingShootsForPlayer(
  stats: ShootingStat[],
  sessionDates: string[],
): number {
  const statsByDate = new Map(
    stats.filter((stat) => stat.date !== 'legacy').map((stat) => [stat.date, stat]),
  )
  const pendingSessions = sessionDates.filter((date) => {
    const stat = statsByDate.get(date)
    return !stat || stat.pending === true
  }).length
  return pendingSessions * 50
}

export function sessionTotalsForPlayer(
  stats: ShootingStat[],
): { attempts: number; makes: number } {
  return stats.reduce(
    (totals, session) => {
      if (!session.pending) {
        totals.attempts += session.attempts
        totals.makes += session.makes
      }
      return totals
    },
    { attempts: 0, makes: 0 },
  )
}
