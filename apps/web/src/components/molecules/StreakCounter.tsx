import { useState, type CSSProperties } from 'react'
import { cn } from '../../lib/cn.ts'

/**
 * A number that rolls when it changes: the old value slides out, the new one slides in
 * (up when it grows, down when it shrinks). Under reduced motion it just swaps.
 */
export function StreakCounter({ value, className }: { value: number; className?: string }) {
  const [shown, setShown] = useState(value)
  const [outgoing, setOutgoing] = useState<number | null>(null)

  // Adjust state while rendering when the prop changes (React's documented alternative to an effect).
  if (value !== shown) {
    setOutgoing(shown)
    setShown(value)
  }

  const rising = outgoing === null || value > outgoing

  return (
    <span
      className={cn(
        'relative inline-grid h-[1em] overflow-hidden font-mono leading-none font-bold tabular-nums',
        className,
      )}
    >
      {outgoing !== null && (
        <span
          key={`out-${outgoing}-${value}`}
          aria-hidden="true"
          className="animate-tick-out [grid-area:1/1] motion-reduce:hidden"
          style={{ '--tick-to': rising ? '-100%' : '100%' } as CSSProperties}
          onAnimationEnd={() => setOutgoing(null)}
        >
          {outgoing}
        </span>
      )}
      <span
        key={`in-${value}`}
        data-testid="streak-value"
        className={cn('[grid-area:1/1]', outgoing !== null && 'animate-tick-in')}
        style={{ '--tick-from': rising ? '100%' : '-100%' } as CSSProperties}
      >
        {value}
      </span>
    </span>
  )
}
