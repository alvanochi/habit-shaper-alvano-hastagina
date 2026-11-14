import { cn } from '../../lib/cn.ts'

/** Placeholder block shown while data loads, so layout never jumps from blank to full. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulse rounded-base border-3 border-ink/15 bg-ink/5', className)}
    />
  )
}
