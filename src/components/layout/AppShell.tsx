import type { ReactNode } from 'react'
import { AppFooter } from '@/components/layout/AppFooter.tsx'
import { AppHeader } from '@/components/layout/AppHeader.tsx'

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col">
      <AppHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:py-10">{children}</main>
      <AppFooter />
    </div>
  )
}
