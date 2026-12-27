import { Fragment, useState, type KeyboardEvent } from 'react'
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

const CHART_HEIGHT = 264
const CHART_MARGIN = { top: 22, right: 24, bottom: 66, left: 48 }
const DATE_FORMATTER = new Intl.DateTimeFormat('es', {
  day: '2-digit',
  month: 'short',
  year: '2-digit',
  timeZone: 'UTC',
})

function formatSessionDate(date: string): string {
  const parsedDate = new Date(`${date}T00:00:00Z`)
  return Number.isNaN(parsedDate.getTime())
    ? date
    : DATE_FORMATTER.format(parsedDate)
}

function PlayerProgressChart({ player }: { player: Player }) {
  const sessions = player.stats
    .filter((stat) => stat.date !== 'legacy' && !stat.pending)
    .sort((a, b) => a.date.localeCompare(b.date))

  if (sessions.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-zinc-400">
        Aún no hay sesiones registradas para este jugador.
      </p>
    )
  }

  const width = Math.max(240, sessions.length * 84 + 48)
  const plotWidth = width - CHART_MARGIN.left - CHART_MARGIN.right
  const plotHeight = CHART_HEIGHT - CHART_MARGIN.top - CHART_MARGIN.bottom
  const points = sessions.map((session, index) => ({
    x:
      sessions.length === 1
        ? CHART_MARGIN.left + plotWidth / 2
        : CHART_MARGIN.left + (index / (sessions.length - 1)) * plotWidth,
    y:
      CHART_MARGIN.top +
      plotHeight -
      (Math.min(Math.max(session.makes, 0), 50) / 50) * plotHeight,
    makes: session.makes,
    date: session.date,
  }))

  return (
    <div className="overflow-x-auto">
      <svg
        aria-label={`Anotaciones de ${player.name} por fecha de sesión`}
        className="block h-auto w-full"
        height={CHART_HEIGHT}
        role="img"
        style={{ minWidth: `${width}px` }}
        viewBox={`0 0 ${width} ${CHART_HEIGHT}`}
      >
        <title>Evolución de tiros de {player.name}</title>
        {[0, 10, 20, 30, 40, 50].map((value) => {
          const y =
            CHART_MARGIN.top + plotHeight - (value / 50) * plotHeight
          return (
            <g key={value}>
              <line
                stroke="#3f3f46"
                strokeDasharray={value === 0 ? undefined : '4 5'}
                x1={CHART_MARGIN.left}
                x2={width - CHART_MARGIN.right}
                y1={y}
                y2={y}
              />
              <text
                fill="#a1a1aa"
                fontSize="11"
                textAnchor="end"
                x={CHART_MARGIN.left - 10}
                y={y}
                dominantBaseline="middle"
              >
                {value}
              </text>
            </g>
          )
        })}
        <polyline
          fill="none"
          points={points.map(({ x, y }) => `${x},${y}`).join(' ')}
          stroke="#40e0d0"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="3"
        />
        {points.map(({ x, y, makes, date }) => (
          <g key={date}>
            <circle cx={x} cy={y} fill="#40e0d0" r="5" />
            <text
              fill="#f4f4f5"
              fontSize="12"
              fontWeight="600"
              textAnchor="middle"
              x={x}
              y={y - 11}
            >
              {makes}
            </text>
            <text
              fill="#a1a1aa"
              fontSize="11"
              textAnchor="middle"
              x={x}
              y={CHART_HEIGHT - CHART_MARGIN.bottom + 24}
            >
              {formatSessionDate(date)}
            </text>
          </g>
        ))}
        <text
          fill="#a1a1aa"
          fontSize="11"
          textAnchor="middle"
          x={width / 2}
          y={CHART_HEIGHT - 8}
        >
          Fecha de sesión
        </text>
      </svg>
    </div>
  )
}

function PlayerProgressPanel({
  player,
  id,
  onClose,
}: {
  player: Player
  id: string
  onClose: () => void
}) {
  return (
    <section className="space-y-4" id={id}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h3 className="font-medium text-zinc-50">
          Evolución de tiros · {player.name}
        </h3>
        <button
          className="self-start rounded-md border border-zinc-700 px-3 py-1.5 text-sm text-zinc-300 transition-colors hover:border-[#40e0d0] hover:text-[#40e0d0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#40e0d0] sm:self-auto"
          onClick={onClose}
          type="button"
        >
          Ocultar progreso
        </button>
      </div>
      <PlayerProgressChart player={player} />
    </section>
  )
}

function MobileMetric({
  label,
  value,
  className,
}: {
  label: string
  value: string | number
  className?: string
}) {
  return (
    <div className="min-w-0 rounded-md bg-zinc-950/70 px-3 py-2">
      <dt className="text-xs text-zinc-400">{label}</dt>
      <dd className={cn('mt-1 truncate text-sm font-medium tabular-nums', className)}>
        {value}
      </dd>
    </div>
  )
}

export function PlayersTable({ players }: { players: Player[] }) {
  const [expandedPlayerId, setExpandedPlayerId] = useState<string | null>(null)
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
          <>
            <div className="divide-y divide-zinc-800 md:hidden">
              {rankedPlayers.map((player) => {
                const { attempts, makes } = sessionTotalsForPlayer(player.stats)
                const accuracy = attempts > 0 ? (makes / attempts) * 100 : 0
                const isExpanded = expandedPlayerId === player.id
                const pending = pendingShootsForPlayer(player.stats, sessionDates)
                const toggleExpanded = () =>
                  setExpandedPlayerId((current) =>
                    current === player.id ? null : player.id,
                  )
                const handleCardKeyDown = (
                  event: KeyboardEvent<HTMLDivElement>,
                ) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    toggleExpanded()
                  }
                }
                return (
                  <article className="p-3" key={player.id}>
                    <div
                      aria-controls={`mobile-player-progress-${player.id}`}
                      aria-expanded={isExpanded}
                      aria-label={`Ver evolución de ${player.name}`}
                      className="w-full cursor-pointer rounded-lg p-2 text-left transition-colors hover:bg-zinc-800/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#40e0d0]"
                      onClick={toggleExpanded}
                      onKeyDown={handleCardKeyDown}
                      role="button"
                      tabIndex={0}
                    >
                      <div className="flex items-center gap-3">
                        <Avatar>
                          {player.avatarUrl ? (
                            <AvatarImage src={player.avatarUrl} alt="" />
                          ) : null}
                          <AvatarFallback>{nicknameInitials(player.nickname)}</AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-zinc-50">{player.name}</p>
                          <p className="text-xs text-zinc-400">Edad {player.age}</p>
                        </div>
                        <svg
                          aria-hidden="true"
                          className={cn(
                            'size-5 shrink-0 text-zinc-400 transition-transform',
                            isExpanded && 'rotate-180',
                          )}
                          fill="none"
                          viewBox="0 0 24 24"
                        >
                          <path
                            d="m6 9 6 6 6-6"
                            stroke="currentColor"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                          />
                        </svg>
                      </div>
                      <dl className="mt-4 grid grid-cols-2 gap-2">
                        <MobileMetric label="Intentos" value={attempts} />
                        <MobileMetric label="Anotados" value={makes} />
                        <MobileMetric
                          className="text-orange-400"
                          label="Pendientes"
                          value={pending}
                        />
                        <MobileMetric
                          className={
                            accuracy >= ACCURACY_ACCENT_THRESHOLD
                              ? 'text-[#40e0d0]'
                              : 'text-zinc-50'
                          }
                          label="% Precisión"
                          value={`${accuracy.toFixed(1)}%`}
                        />
                      </dl>
                    </div>
                    {isExpanded ? (
                      <div className="mt-3 border-t border-zinc-800 px-2 pt-4">
                        <PlayerProgressPanel
                          id={`mobile-player-progress-${player.id}`}
                          onClose={() => setExpandedPlayerId(null)}
                          player={player}
                        />
                      </div>
                    ) : null}
                  </article>
                )
              })}
            </div>
            <div className="hidden md:block">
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
                    const { attempts, makes } = sessionTotalsForPlayer(player.stats)
                    const accuracy = attempts > 0 ? (makes / attempts) * 100 : 0
                    const highlight = accuracy >= ACCURACY_ACCENT_THRESHOLD
                    const isExpanded = expandedPlayerId === player.id
                    const toggleExpanded = () =>
                      setExpandedPlayerId((current) =>
                        current === player.id ? null : player.id,
                      )
                    const handleRowKeyDown = (
                      event: KeyboardEvent<HTMLTableRowElement>,
                    ) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        toggleExpanded()
                      }
                    }
                    return (
                      <Fragment key={player.id}>
                        <TableRow
                          aria-controls={`desktop-player-progress-${player.id}`}
                          aria-expanded={isExpanded}
                          aria-label={`Ver evolución de ${player.name}`}
                          className="cursor-pointer transition-[background-color,box-shadow] duration-300 ease-out motion-reduce:transition-none hover:bg-zinc-800/50 hover:shadow-[inset_3px_0_0_0_#40e0d0] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#40e0d0] focus-visible:outline-offset-[-2px]"
                          onClick={toggleExpanded}
                          onKeyDown={handleRowKeyDown}
                          tabIndex={0}
                        >
                          <TableCell>
                            <Avatar>
                              {player.avatarUrl ? (
                                <AvatarImage src={player.avatarUrl} alt="" />
                              ) : null}
                              <AvatarFallback>
                                {nicknameInitials(player.nickname)}
                              </AvatarFallback>
                            </Avatar>
                          </TableCell>
                          <TableCell className="font-medium text-zinc-50">
                            {player.name}
                          </TableCell>
                          <TableCell className="tabular-nums text-zinc-50">
                            {player.age}
                          </TableCell>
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
                        {isExpanded ? (
                          <TableRow className="bg-zinc-950/70 hover:bg-zinc-950/70">
                            <TableCell className="p-0" colSpan={7}>
                              <div className="px-6 py-5">
                                <PlayerProgressPanel
                                  id={`desktop-player-progress-${player.id}`}
                                  onClose={() => setExpandedPlayerId(null)}
                                  player={player}
                                />
                              </div>
                            </TableCell>
                          </TableRow>
                        ) : null}
                      </Fragment>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </div>
    </section>
  )
}
