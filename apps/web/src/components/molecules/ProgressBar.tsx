import { cn } from '../../lib/cn.ts'

/** Pill progress bar that grows from the left on mount; turns green at 100%. */
export function ProgressBar({
  percent,
  label,
  fillClass,
  className,
}: {
  percent: number
  label: string
  /** Overrides the fill colour, e.g. on a card whose background is already the success colour. */
  fillClass?: string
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
          // Tailwind resolves conflicts by stylesheet order, not class order: never stack two bg-*.
          fillClass ?? (value === 100 ? 'bg-success' : 'bg-accent'),
          value > 0 && value < 100 && 'border-r-2 border-ink',
        )}
        style={{ width: `${value}%` }}
      />
    </div>
  )
}
