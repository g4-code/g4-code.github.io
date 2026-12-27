import { useState } from 'react'
import { PasscodeGate } from '@/components/PasscodeGate.tsx'
import { PlayersTable } from '@/components/PlayersTable.tsx'
import { AppShell } from '@/components/layout/AppShell.tsx'
import { isUnlocked } from '@/lib/auth.ts'
import { loadPlayers } from '@/lib/players.ts'
import { loadShootingSessions } from '@/lib/shootingSessions.ts'

export function LigaPage() {
  const [unlocked, setUnlocked] = useState(() => isUnlocked())
  const players = unlocked ? loadPlayers() : []
  const sessions = unlocked ? loadShootingSessions() : []

  if (!unlocked) {
    return <PasscodeGate onUnlocked={() => setUnlocked(true)} />
  }

  return (
    <AppShell>
      <PlayersTable players={players} sessions={sessions} />
    </AppShell>
  )
}
