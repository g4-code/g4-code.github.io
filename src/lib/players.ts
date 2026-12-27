import seedPlayers from '@/data/players.json' with { type: 'json' }
import { loadAvatar } from '@/lib/avatar.ts'
import { loadShootingSessions } from '@/lib/shootingSessions.ts'
import type { Player, ShootingStat } from '@/types/player.ts'

/**
 * Player data access for the POC.
 * Pages should keep calling this module so a later API swap stays local to this file.
 * Load = JSON seed + localStorage extras, deduped by id (the local record wins).
 */
export const EXTRA_PLAYERS_KEY = 'ligabb_players_extra'
export const REMOVED_PLAYERS_KEY = 'ligabb_players_removed'

/** Accuracy at or above this percent uses the accent color. */
export const ACCURACY_ACCENT_THRESHOLD = 40

export function accuracyPercent(player: Player): number {
  const attendedStats = player.stats.filter((stat) => !stat.pending)
  const attempts = attendedStats.reduce((total, stat) => total + stat.attempts, 0)
  const makes = attendedStats.reduce((total, stat) => total + stat.makes, 0)
  return attempts > 0 ? (makes / attempts) * 100 : 0
}

export function formatAccuracy(player: Player): string {
  return accuracyPercent(player).toFixed(1)
}

export function nicknameInitials(nickname: string): string {
  const parts = nickname.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  const first = parts[0] ?? ''
  if (parts.length === 1) return first.slice(0, 2).toUpperCase()
  const second = parts[1] ?? ''
  return `${first[0] ?? ''}${second[0] ?? ''}`.toUpperCase()
}

function isShootingStat(value: unknown): value is ShootingStat {
  if (typeof value !== 'object' || value === null) return false
  const record = value as Record<string, unknown>
  return (
    typeof record.date === 'string' &&
    typeof record.attempts === 'number' &&
    Number.isInteger(record.attempts) &&
    record.attempts >= 0 &&
    typeof record.makes === 'number' &&
    Number.isInteger(record.makes) &&
    record.makes >= 0 &&
    record.makes <= record.attempts &&
    (record.pending === undefined || typeof record.pending === 'boolean')
  )
}

function parsePlayer(value: unknown): Player | null {
  if (typeof value !== 'object' || value === null) return null
  const record = value as Record<string, unknown>
  if (
    typeof record.id !== 'string' ||
    typeof record.name !== 'string' ||
    typeof record.nickname !== 'string' ||
    typeof record.age !== 'number' ||
    !(record.avatarUrl === null || typeof record.avatarUrl === 'string')
  ) {
    return null
  }

  let stats: ShootingStat[]
  if (Array.isArray(record.stats)) {
    if (!record.stats.every(isShootingStat)) return null
    stats = record.stats
  } else if (
    typeof record.stats === 'object' &&
    record.stats !== null &&
    typeof (record.stats as Record<string, unknown>).attempts === 'number' &&
    typeof (record.stats as Record<string, unknown>).makes === 'number'
  ) {
    const legacyStats = record.stats as Record<string, number>
    stats = [
      {
        date: 'legacy',
        attempts: legacyStats.attempts,
        makes: legacyStats.makes,
      },
    ]
  } else {
    return null
  }

  return {
    id: record.id,
    name: record.name,
    nickname: record.nickname,
    age: record.age,
    avatarUrl: record.avatarUrl,
    stats,
  }
}

export function loadExtraPlayers(): Player[] {
  try {
    const raw = localStorage.getItem(EXTRA_PLAYERS_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.map(parsePlayer).filter((player): player is Player => player !== null)
  } catch {
    return []
  }
}

export function saveExtraPlayer(player: Player): void {
  const extras = loadExtraPlayers().filter((item) => item.id !== player.id)
  extras.push({ ...player, avatarUrl: null })
  localStorage.setItem(EXTRA_PLAYERS_KEY, JSON.stringify(extras))
}

export function removePlayer(playerId: string): void {
  const removed = new Set(loadRemovedPlayerIds())
  removed.add(playerId)
  localStorage.setItem(REMOVED_PLAYERS_KEY, JSON.stringify([...removed]))
}

function loadRemovedPlayerIds(): string[] {
  try {
    const raw = localStorage.getItem(REMOVED_PLAYERS_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : []
  } catch {
    return []
  }
}

function withStoredAvatar(player: Player): Player {
  const stored = loadAvatar(player.id)
  if (!stored) return player
  return { ...player, avatarUrl: stored }
}

function withShootingSessionStats(
  player: Player,
  sessions: ReturnType<typeof loadShootingSessions>,
): Player {
  const statsByDate = new Map(player.stats.map((stat) => [stat.date, stat]))
  for (const session of sessions) {
    const result = session.results[player.id]
    if (!result) continue
    statsByDate.set(session.date, {
      date: session.date,
      attempts: session.attempts,
      makes: result.makes,
      pending: result.pending,
    })
  }
  return { ...player, stats: [...statsByDate.values()] }
}

function normalizedName(name: string): string {
  return name
    .trim()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
}

function hasRecordedAttempts(player: Player): boolean {
  return player.stats.some((stat) => stat.attempts > 0 || stat.makes > 0)
}

export function loadPlayers(): Player[] {
  const byId = new Map<string, Player>()
  const removedIds = new Set(loadRemovedPlayerIds())
  for (const player of (seedPlayers as unknown[]).map(parsePlayer)) {
    if (player === null) continue
    if (!removedIds.has(player.id)) byId.set(player.id, player)
  }
  for (const player of loadExtraPlayers()) {
    if (!removedIds.has(player.id)) byId.set(player.id, player)
  }

  const sessions = loadShootingSessions()
  const players = [...byId.values()].map((player) =>
    withShootingSessionStats(player, sessions),
  )
  const namesWithStats = new Set(
    players
      .filter(hasRecordedAttempts)
      .map((player) => normalizedName(player.name)),
  )
  return players
    .filter(
      (player) =>
        hasRecordedAttempts(player) ||
        !namesWithStats.has(normalizedName(player.name)),
    )
    .map(withStoredAvatar)
    .sort((a, b) => {
      const diff = accuracyPercent(b) - accuracyPercent(a)
      if (diff !== 0) return diff
      return a.name.localeCompare(b.name, 'es')
    })
}

export function createPlayerId(nickname: string): string {
  const slug =
    nickname
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 32) || 'jugador'
  return `${slug}-${crypto.randomUUID().slice(0, 8)}`
}
