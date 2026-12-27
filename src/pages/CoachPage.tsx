import { useState, type ChangeEvent, type FormEvent } from 'react'
import { PasscodeGate } from '@/components/PasscodeGate.tsx'
import { AppShell } from '@/components/layout/AppShell.tsx'
import { Button } from '@/components/ui/button.tsx'
import { Input } from '@/components/ui/input.tsx'
import { Label } from '@/components/ui/label.tsx'
import { isUnlocked } from '@/lib/auth.ts'
import { loadPlayers, removePlayer } from '@/lib/players.ts'
import {
  loadShootingSessions,
  saveShootingSession,
  type AttemptCount,
  type PlayerSessionResult,
  type ShootingSession,
} from '@/lib/shootingSessions.ts'

const ATTEMPT_COUNTS: AttemptCount[] = [25, 50, 100]

function shootingDates(): string[] {
  const dates: string[] = []
  const start = Date.UTC(2026, 11, 1)
  const end = Date.UTC(2028, 11, 31)

  for (let timestamp = start; timestamp <= end; timestamp += 86_400_000) {
    const date = new Date(timestamp)
    if (date.getUTCDay() === 6) dates.push(date.toISOString().slice(0, 10))
  }

  return dates
}

const DATES = shootingDates()

function todayKey(): string {
  const today = new Date()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${today.getFullYear()}-${month}-${day}`
}

function defaultDate(): string {
  const availableDates = DATES.filter((date) => date <= todayKey())
  return availableDates.at(-1) ?? DATES[0] ?? '2026-12-05'
}

function initialValues(
  session: ShootingSession | undefined,
  players: ReturnType<typeof loadPlayers>,
  date: string,
) {
  const scores: Record<string, string> = {}
  const pending: Record<string, boolean> = {}

  for (const player of players) {
    const result = session?.results[player.id]
    const stat = player.stats.find((item) => item.date === date)
    scores[player.id] = result
      ? String(result.makes)
      : stat
        ? String(stat.makes)
        : ''
    pending[player.id] = result?.pending ?? stat?.pending ?? false
  }

  return { scores, pending }
}

function attemptsForDate(
  session: ShootingSession | undefined,
  players: ReturnType<typeof loadPlayers>,
  date: string,
): AttemptCount {
  const attemptCount =
    session?.attempts ?? players.find((player) =>
      player.stats.some((stat) => stat.date === date),
    )?.stats.find((stat) => stat.date === date)?.attempts
  return ATTEMPT_COUNTS.includes(attemptCount as AttemptCount)
    ? (attemptCount as AttemptCount)
    : 50
}

function CoachForm() {
  const [players, setPlayers] = useState(() => loadPlayers())
  const [sessions, setSessions] = useState(() => loadShootingSessions())
  const [date, setDate] = useState(defaultDate)
  const [attempts, setAttempts] = useState<AttemptCount>(() =>
    attemptsForDate(undefined, loadPlayers(), defaultDate()),
  )
  const [scores, setScores] = useState<Record<string, string>>(() =>
    initialValues(undefined, loadPlayers(), defaultDate()).scores,
  )
  const [pending, setPending] = useState<Record<string, boolean>>(() =>
    initialValues(undefined, loadPlayers(), defaultDate()).pending,
  )
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  function onDateChange(event: ChangeEvent<HTMLSelectElement>) {
    const nextDate = event.target.value
    const existing = sessions.find((session) => session.date === nextDate)
    const values = initialValues(existing, players, nextDate)
    setDate(nextDate)
    setAttempts(attemptsForDate(existing, players, nextDate))
    setScores(values.scores)
    setPending(values.pending)
    setError(null)
    setSaved(false)
  }

  function onAttemptsChange(event: ChangeEvent<HTMLSelectElement>) {
    const value = Number(event.target.value)
    if (ATTEMPT_COUNTS.includes(value as AttemptCount)) {
      setAttempts(value as AttemptCount)
      setSaved(false)
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSaved(false)

    const results: Record<string, PlayerSessionResult> = {}
    for (const player of players) {
      const isPending = pending[player.id] ?? false
      const scoreText = scores[player.id]?.trim() ?? ''
      const makes = isPending || scoreText === '' ? 0 : Number(scoreText)
      if (!isPending && (!Number.isInteger(makes) || makes < 0 || makes > attempts)) {
        setError(`El puntaje de ${player.name} debe estar entre 0 y ${attempts}.`)
        return
      }
      results[player.id] = { makes, pending: isPending }
    }

    try {
      saveShootingSession({ date, attempts, results })
      setSessions(loadShootingSessions())
      setPlayers(loadPlayers())
      setSaved(true)
    } catch {
      setError('No se pudo guardar la sesión en este navegador.')
    }
  }

  function onRemovePlayer(playerId: string) {
    try {
      removePlayer(playerId)
      const remainingPlayers = loadPlayers()
      const values = initialValues(
        sessions.find((session) => session.date === date),
        remainingPlayers,
        date,
      )
      setPlayers(remainingPlayers)
      setScores(values.scores)
      setPending(values.pending)
      setError(null)
      setSaved(false)
    } catch {
      setError('No se pudo eliminar el jugador en este navegador.')
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <div>
        <h2 className="text-2xl font-medium text-zinc-50">Sesión de tiros</h2>
        <p className="mt-1 text-sm text-zinc-400">
          Captura los puntos de cada jugador. Los datos se guardan en este navegador.
        </p>
      </div>

      <form className="space-y-6" onSubmit={onSubmit}>
        <section className="grid gap-4 rounded-xl border border-zinc-800 bg-zinc-900 p-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="shooting-date">Fecha</Label>
            <select
              id="shooting-date"
              value={date}
              onChange={onDateChange}
              className="flex h-10 w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-50 outline-none focus-visible:ring-2 focus-visible:ring-[#40e0d0]"
            >
              {DATES.map((option) => (
                <option key={option} value={option}>
                  {new Date(`${option}T12:00:00Z`).toLocaleDateString('es-MX', {
                    day: 'numeric',
                    month: 'long',
                    timeZone: 'UTC',
                    year: 'numeric',
                  })}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="attempt-count">Intentos por jugador</Label>
            <select
              id="attempt-count"
              value={attempts}
              onChange={onAttemptsChange}
              className="flex h-10 w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-50 outline-none focus-visible:ring-2 focus-visible:ring-[#40e0d0]"
            >
              {ATTEMPT_COUNTS.map((count) => (
                <option key={count} value={count}>
                  {count}
                </option>
              ))}
            </select>
          </div>
        </section>

        <section className="space-y-3">
          <h3 className="text-lg font-medium text-zinc-50">Jugadores</h3>
          {players.length === 0 ? (
            <p className="rounded-lg border border-zinc-800 bg-zinc-900 p-4 text-sm text-zinc-400">
              No hay jugadores registrados.
            </p>
          ) : (
            players.map((player) => (
              <div
                key={player.id}
                className="grid gap-4 rounded-lg border border-zinc-800 bg-zinc-900 p-4 sm:grid-cols-[minmax(0,1fr)_8rem_auto]"
              >
                <div className="space-y-1">
                  <p className="font-medium text-zinc-50">{player.name}</p>
                  <p className="text-sm text-zinc-400">{player.nickname}</p>
                  <label className="flex cursor-pointer items-center gap-2 pt-2 text-sm text-zinc-300">
                    <input
                      type="checkbox"
                      checked={pending[player.id] ?? false}
                      onChange={(event) => {
                        setPending((current) => ({
                          ...current,
                          [player.id]: event.target.checked,
                        }))
                        setSaved(false)
                      }}
                      className="size-4 accent-[#40e0d0]"
                    />
                    Pendientes
                  </label>
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`score-${player.id}`}>Anotados</Label>
                  <Input
                    id={`score-${player.id}`}
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={attempts}
                    step={1}
                    value={scores[player.id] ?? ''}
                    disabled={pending[player.id] ?? false}
                    onChange={(event) => {
                      setScores((current) => ({
                        ...current,
                        [player.id]: event.target.value,
                      }))
                      setSaved(false)
                    }}
                  />
                </div>
                <div className="flex items-end">
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full border-red-800 text-red-400 hover:bg-red-950/40"
                    onClick={() => onRemovePlayer(player.id)}
                  >
                    Eliminar
                  </Button>
                </div>
              </div>
            ))
          )}
        </section>

        {error ? (
          <p className="text-sm text-red-500" role="alert">
            {error}
          </p>
        ) : null}
        {saved ? (
          <p className="text-sm text-[#40e0d0]" role="status">
            Sesión guardada.
          </p>
        ) : null}
        <Button type="submit" disabled={players.length === 0}>
          Guardar sesión
        </Button>
      </form>
    </div>
  )
}

export function CoachPage() {
  const [unlocked, setUnlocked] = useState(isUnlocked)

  if (!unlocked) {
    return (
      <PasscodeGate
        onUnlocked={() => setUnlocked(true)}
        title="Zona de entrenador"
        description="Ingresa el código para capturar una sesión."
      />
    )
  }

  return (
    <AppShell>
      <CoachForm />
    </AppShell>
  )
}
