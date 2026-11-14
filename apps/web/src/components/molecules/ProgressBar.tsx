import { cn } from '../../lib/cn.ts'

/** Pill progress bar that grows from the left on mount; turns green at 100%. */
export function ProgressBar({
  percent,
  label,
  className,
}: {
  percent: number
  label: string
  className?: string
}) {
  const value = Math.max(0, Math.min(100, Math.round(percent)))
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      className={cn('h-5 overflow-hidden rounded-full border-2 border-ink bg-surface', className)}
    >
      <span
        className={cn(
          'block h-full origin-left animate-bar',
          value === 100 ? 'bg-success' : 'border-r-2 border-ink bg-accent',
          value === 0 && 'border-r-0',
        )}
        style={{ width: `${value}%` }}
      />
    </div>
  )
}
