import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar.tsx'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table.tsx'
import {
  ACCURACY_ACCENT_THRESHOLD,
  nicknameInitials,
} from '@/lib/players.ts'
import {
  pendingShootsForPlayer,
  sessionTotalsForPlayer,
} from '@/lib/shootingSessions.ts'
import { cn } from '@/lib/utils.ts'
import type { Player } from '@/types/player.ts'

export function PlayersTable({ players }: { players: Player[] }) {
  const sessionDates = [
    ...new Set(
      players.flatMap((player) =>
        player.stats
          .map((stat) => stat.date)
          .filter((date) => date !== 'legacy'),
      ),
    ),
  ]
  const accuracyForPlayer = (player: Player) => {
    const totals = sessionTotalsForPlayer(player.stats)
    return totals.attempts > 0 ? (totals.makes / totals.attempts) * 100 : 0
  }
  const rankedPlayers = [...players].sort((a, b) => {
    const accuracyDiff = accuracyForPlayer(b) - accuracyForPlayer(a)
    return accuracyDiff || a.name.localeCompare(b.name, 'es')
  })

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-xl font-medium text-zinc-50">Jugadores</h2>
        <p className="mt-1 text-sm text-zinc-400">Precisión de tiros de tres, de mayor a menor.</p>
      </div>

      <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900">
        {players.length === 0 ? (
          <p className="px-6 py-16 text-center text-sm text-zinc-400">Aún no hay jugadores.</p>
        ) : (
          <Table className="min-w-[740px]">
            <TableHeader>
              <TableRow className="border-b-2 border-[#40e0d0] hover:bg-transparent">
                <TableHead>Avatar</TableHead>
                <TableHead>Nombre</TableHead>
                <TableHead>Edad</TableHead>
                <TableHead className="text-right">Intentos</TableHead>
                <TableHead className="text-right">Anotados</TableHead>
                <TableHead className="text-right text-orange-400">Pendientes</TableHead>
                <TableHead className="text-right" aria-sort="descending">
                  % Precisión
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rankedPlayers.map((player) => {
                const sessionTotals = sessionTotalsForPlayer(player.stats)
                const { attempts, makes } = sessionTotals
                const accuracy = attempts > 0 ? (makes / attempts) * 100 : 0
                const highlight = accuracy >= ACCURACY_ACCENT_THRESHOLD
                return (
                  <TableRow
                    key={player.id}
                    className="transition-[background-color,box-shadow] duration-300 ease-out motion-reduce:transition-none hover:bg-zinc-800/50 hover:shadow-[inset_3px_0_0_0_#40e0d0]"
                  >
                    <TableCell>
                      <Avatar>
                        {player.avatarUrl ? (
                          <AvatarImage src={player.avatarUrl} alt="" />
                        ) : null}
                        <AvatarFallback>{nicknameInitials(player.nickname)}</AvatarFallback>
                      </Avatar>
                    </TableCell>
                    <TableCell className="font-medium text-zinc-50">{player.name}</TableCell>
                    <TableCell className="tabular-nums text-zinc-50">{player.age}</TableCell>
                    <TableCell className="text-right tabular-nums text-zinc-50">
                      {attempts}
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-zinc-50">
                      {makes}
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-orange-400">
                      {pendingShootsForPlayer(player.stats, sessionDates)}
                    </TableCell>
                    <TableCell
                      className={cn(
                        'text-right tabular-nums',
                        highlight ? 'text-[#40e0d0]' : 'text-zinc-50',
                      )}
                    >
                      {accuracy.toFixed(1)}%
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </div>
    </section>
  )
}
