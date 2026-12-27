import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell.tsx'
import { Button } from '@/components/ui/button.tsx'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.tsx'
import { Input } from '@/components/ui/input.tsx'
import { Label } from '@/components/ui/label.tsx'
import { isUnlocked } from '@/lib/auth.ts'
import { AvatarError, fileToAvatarDataUrl, saveAvatar } from '@/lib/avatar.ts'
import { createPlayerId, saveExtraPlayer } from '@/lib/players.ts'
import type { Player } from '@/types/player.ts'

type FieldErrors = {
  name?: string
  nickname?: string
  age?: string
}

function validate(name: string, nickname: string, age: string): FieldErrors {
  const errors: FieldErrors = {}
  if (name.trim().length < 2) {
    errors.name = 'El nombre debe tener al menos 2 caracteres.'
  }
  if (nickname.trim().length === 0) {
    errors.nickname = 'El apodo es obligatorio.'
  }
  const ageNumber = Number(age)
  if (!Number.isInteger(ageNumber) || ageNumber < 10 || ageNumber > 99) {
    errors.age = 'La edad debe ser un número entre 10 y 99.'
  }
  return errors
}

export function RegistroPage() {
  if (!isUnlocked()) {
    return <Navigate to="/ligabb" replace />
  }

  return (
    <AppShell>
      <RegistroForm />
    </AppShell>
  )
}

function RegistroForm() {
  const fileRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('')
  const [nickname, setNickname] = useState('')
  const [age, setAge] = useState('')
  const [avatarDataUrl, setAvatarDataUrl] = useState<string | null>(null)
  const [avatarError, setAvatarError] = useState<string | null>(null)
  const [processing, setProcessing] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  async function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    setAvatarError(null)
    setSuccess(false)
    if (!file) {
      setAvatarDataUrl(null)
      return
    }

    setProcessing(true)
    try {
      const dataUrl = await fileToAvatarDataUrl(file)
      setAvatarDataUrl(dataUrl)
    } catch (error) {
      setAvatarDataUrl(null)
      setAvatarError(
        error instanceof AvatarError ? error.message : 'No se pudo procesar la foto.',
      )
      if (fileRef.current) fileRef.current.value = ''
    } finally {
      setProcessing(false)
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSuccess(false)
    setFormError(null)

    const nextErrors = validate(name, nickname, age)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0 || avatarError || processing) return

    const player: Player = {
      id: createPlayerId(nickname),
      name: name.trim(),
      nickname: nickname.trim(),
      age: Number(age),
      type: 'player',
      avatarUrl: null,
      stats: { attempts: 0, makes: 0 },
    }

    try {
      saveExtraPlayer(player)
      if (avatarDataUrl) saveAvatar(player.id, avatarDataUrl)
    } catch {
      setFormError('No se pudo guardar en este navegador.')
      return
    }

    setName('')
    setNickname('')
    setAge('')
    setAvatarDataUrl(null)
    setErrors({})
    if (fileRef.current) fileRef.current.value = ''
    setSuccess(true)
  }

  return (
    <div className="mx-auto w-full max-w-lg">
      <Card>
        <CardHeader>
          <CardTitle>Registro</CardTitle>
          <CardDescription>El jugador queda guardado en este navegador.</CardDescription>
        </CardHeader>
        <CardContent className="pt-2">
          <form className="space-y-5" noValidate autoComplete="off" onSubmit={onSubmit}>
            <div className="space-y-2">
              <Label htmlFor="nombre">Nombre</Label>
              <Input
                id="nombre"
                value={name}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? 'nombre-error' : undefined}
                onChange={(event) => setName(event.target.value)}
              />
              {errors.name ? (
                <p id="nombre-error" className="text-sm text-red-500" role="alert">
                  {errors.name}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="apodo">Apodo</Label>
              <Input
                id="apodo"
                value={nickname}
                aria-invalid={Boolean(errors.nickname)}
                aria-describedby={errors.nickname ? 'apodo-error' : undefined}
                onChange={(event) => setNickname(event.target.value)}
              />
              {errors.nickname ? (
                <p id="apodo-error" className="text-sm text-red-500" role="alert">
                  {errors.nickname}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="edad">Edad</Label>
              <Input
                id="edad"
                type="number"
                inputMode="numeric"
                min={10}
                max={99}
                step={1}
                value={age}
                aria-invalid={Boolean(errors.age)}
                aria-describedby={errors.age ? 'edad-error' : undefined}
                onChange={(event) => setAge(event.target.value)}
              />
              {errors.age ? (
                <p id="edad-error" className="text-sm text-red-500" role="alert">
                  {errors.age}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="avatar">Avatar</Label>
              <Input
                ref={fileRef}
                id="avatar"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                aria-describedby="avatar-help"
                onChange={onFile}
              />
              <p id="avatar-help" className="text-sm leading-relaxed text-zinc-400">
                La foto se guarda solo en este navegador. Para publicarla en el sitio para todos,
                hay que subirla al repositorio o usar almacenamiento en la nube más adelante.
              </p>
              {processing ? <p className="text-sm text-zinc-400">Procesando foto…</p> : null}
              {avatarError ? (
                <p className="text-sm text-red-500" role="alert">
                  {avatarError}
                </p>
              ) : null}
              {avatarDataUrl ? (
                <img
                  src={avatarDataUrl}
                  alt="Vista previa del avatar"
                  className="size-16 rounded-full border border-zinc-800 object-cover"
                />
              ) : null}
            </div>

            {formError ? (
              <p className="text-sm text-red-500" role="alert">
                {formError}
              </p>
            ) : null}
            {success ? (
              <p
                role="status"
                className="border-l-2 border-[#40e0d0] pl-3 text-sm text-zinc-50"
              >
                Jugador guardado (solo en este navegador).
              </p>
            ) : null}

            <Button type="submit" disabled={processing}>
              Guardar jugador
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
