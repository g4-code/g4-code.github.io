import { Link, useLocation } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button.tsx'

export function AppHeader() {
  const { pathname } = useLocation()
  const onRegistro = pathname.startsWith('/registroligabb')

  return (
    <header className="border-b border-zinc-800">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-4">
        <h1 className="min-w-0 text-base font-medium leading-snug tracking-tight text-zinc-50 sm:text-lg">
          Liga de tiros triples Quinto Sol
        </h1>
        <Link
          to={onRegistro ? '/ligabb' : '/registroligabb'}
          className={buttonVariants({ variant: 'outline' })}
        >
          {onRegistro ? 'Volver' : 'Registro'}
        </Link>
      </div>
    </header>
  )
}
