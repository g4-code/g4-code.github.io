import seedPlayers from '@/data/players.json' with { type: 'json' }
import { loadAvatar } from '@/lib/avatar.ts'
import type { Player } from '@/types/player.ts'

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
  const { attempts, makes } = player.stats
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

function isPlayer(value: unknown): value is Player {
  if (typeof value !== 'object' || value === null) return false
  const record = value as Record<string, unknown>
  const stats = record.stats
  if (typeof stats !== 'object' || stats === null) return false
  const statsRecord = stats as Record<string, unknown>
  return (
    typeof record.id === 'string' &&
    typeof record.name === 'string' &&
    typeof record.nickname === 'string' &&
    typeof record.age === 'number' &&
    (record.avatarUrl === null || typeof record.avatarUrl === 'string') &&
    typeof statsRecord.attempts === 'number' &&
    typeof statsRecord.makes === 'number'
  )
}

export function loadExtraPlayers(): Player[] {
  try {
    const raw = localStorage.getItem(EXTRA_PLAYERS_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(isPlayer)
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

export function loadPlayers(): Player[] {
  const byId = new Map<string, Player>()
  const removedIds = new Set(loadRemovedPlayerIds())
  for (const player of (seedPlayers as unknown[]).filter(isPlayer)) {
    if (!removedIds.has(player.id)) byId.set(player.id, player)
  }
  for (const player of loadExtraPlayers()) {
    if (!removedIds.has(player.id)) byId.set(player.id, player)
  }

  return [...byId.values()].map(withStoredAvatar).sort((a, b) => {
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
