import { useState, type FormEvent } from 'react'
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card.tsx'
import { Button } from '@/components/ui/button.tsx'
import { Input } from '@/components/ui/input.tsx'
import { Label } from '@/components/ui/label.tsx'
import { unlockWithPasscode } from '@/lib/auth.ts'

export function PasscodeGate({
  onUnlocked,
  title = 'Liga de tiros triples Quinto Sol',
  description = 'Ingresa el código para ver la liga.',
}: {
  onUnlocked: () => void
  title?: string
  description?: string
}) {
  const [code, setCode] = useState('')
  const [error, setError] = useState(false)

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (unlockWithPasscode(code)) {
      onUnlocked()
      return
    }
    setError(true)
  }

  return (
    <div className="flex min-h-svh items-center justify-center bg-[#0a0a0a] px-4 py-10">
      <Card className="w-full max-w-md">
        <CardHeader>
          <h1 className="text-xl font-medium leading-snug text-zinc-50">{title}</h1>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent className="pt-2">
          <form className="space-y-4" noValidate onSubmit={onSubmit}>
            <div className="space-y-2">
              <Label htmlFor="passcode">Código</Label>
              <Input
                id="passcode"
                type="password"
                autoComplete="off"
                autoFocus
                value={code}
                aria-invalid={error}
                aria-describedby={error ? 'passcode-error' : undefined}
                onChange={(event) => {
                  setCode(event.target.value)
                  if (error) setError(false)
                }}
              />
              {error ? (
                <p id="passcode-error" className="text-sm text-red-500" role="alert">
                  Código incorrecto
                </p>
              ) : null}
            </div>
            <Button type="submit" className="w-full">
              Entrar
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
