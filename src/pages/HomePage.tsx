import { AppShell } from '@/components/layout/AppShell.tsx'

export function HomePage() {
  return (
    <AppShell>
      <section className="mx-auto flex w-full max-w-2xl flex-col items-center gap-5 py-16 text-center">
        <p className="text-2xl font-medium leading-relaxed text-zinc-50">
          This site is under construction. Thanks for passing by... g4
        </p>
        <a
          href="https://es.stackoverflow.com/users/g-4"
          target="_blank"
          rel="noreferrer"
          className="text-sm text-[#40e0d0] underline underline-offset-4 hover:text-[#5ee8db]"
        >
          Stack Overflow
        </a>
      </section>
    </AppShell>
  )
}
