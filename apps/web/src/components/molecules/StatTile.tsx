import { cn } from '../../lib/cn.ts'
import { Card } from '../atoms/Card.tsx'

/** Big number with a label, for the habit detail summary row. */
export function StatTile({
  label,
  value,
  unit,
  featured = false,
}: {
  label: string
  value: number
  unit: string
  featured?: boolean
}) {
  return (
    <Card
      tone={featured ? 'primary' : 'surface'}
      className={cn('grid gap-1.5', featured && 'shadow-duo-secondary')}
    >
      <span
        className={cn('text-xs font-bold tracking-widest uppercase', !featured && 'text-muted')}
      >
        {label}
      </span>
      <span className="font-mono text-4xl leading-none font-bold tabular-nums">{value}</span>
      <span className={cn('text-sm', !featured && 'text-muted')}>{unit}</span>
    </Card>
  )
}
