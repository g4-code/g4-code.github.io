import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils.ts'

function Input({ className, type, ...props }: ComponentProps<'input'>) {
  return (
    <input
      type={type}
      className={cn(
        'flex h-10 w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-50 outline-none transition-colors placeholder:text-zinc-500 focus-visible:ring-2 focus-visible:ring-[#40e0d0] disabled:cursor-not-allowed disabled:opacity-50',
        type === 'file' &&
          'h-auto cursor-pointer py-2 text-zinc-400 file:mr-3 file:cursor-pointer file:rounded-md file:border file:border-zinc-700 file:bg-zinc-800 file:px-3 file:py-1.5 file:text-sm file:text-zinc-50',
        className,
      )}
      {...props}
    />
  )
}

export { Input }
