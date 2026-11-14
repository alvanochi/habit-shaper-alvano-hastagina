import type { HabitType, IsoDate } from '@habit-shaper/shared'
import { cn } from '../../lib/cn.ts'
import { formatShortDate, weekDays } from '../../lib/dates.ts'

export type DayStatus =
  | 'inactive' // before the habit started, or in the future
  | 'done' // build: completed
  | 'missed' // build: a past day without completion
  | 'pending' // build: today, not done yet
  | 'clean' // break: no relapse
  | 'relapse' // break: relapsed that day

export const dayStatus = (
  date: IsoDate,
  {
    logged,
    startDate,
    today,
    type,
  }: { logged: ReadonlySet<IsoDate>; startDate: IsoDate; today: IsoDate; type: HabitType },
): DayStatus => {
  if (date < startDate || date > today) return 'inactive'
  if (type === 'break') return logged.has(date) ? 'relapse' : 'clean'
  if (logged.has(date)) return 'done'
  return date === today ? 'pending' : 'missed'
}

const statusClasses: Record<DayStatus, string> = {
  inactive: 'border-ink/25 bg-transparent',
  done: 'border-ink bg-success shadow-brutal-sm animate-fill',
  missed:
    'border-ink bg-[repeating-linear-gradient(45deg,var(--color-surface)_0_4px,#e9dfd3_4px_8px)]',
  pending: 'border-ink border-dashed bg-surface',
  clean: 'border-ink bg-secondary shadow-brutal-sm',
  relapse: 'border-ink bg-danger shadow-brutal-sm animate-fill',
}

const statusLabel: Record<DayStatus, string> = {
  inactive: 'not tracked',
  done: 'done',
  missed: 'missed',
  pending: 'not done yet',
  clean: 'clean',
  relapse: 'relapsed',
}

/** Monday to Sunday cells for one week, coloured by what happened each day. */
export function WeekStrip({
  weekStart,
  loggedDates,
  startDate,
  today,
  type,
}: {
  weekStart: IsoDate
  loggedDates: IsoDate[]
  startDate: IsoDate
  today: IsoDate
  type: HabitType
}) {
  const logged = new Set(loggedDates)
  return (
    <ol className="grid grid-cols-7 gap-1.5" aria-label="This week">
      {weekDays(weekStart).map(({ date, label }) => {
        const status = dayStatus(date, { logged, startDate, today, type })
        return (
          <li key={date} className="grid justify-items-center gap-1 text-xs font-bold">
            <span aria-hidden="true">{label}</span>
            <span
              data-status={status}
              title={`${formatShortDate(date)}: ${statusLabel[status]}`}
              aria-label={`${formatShortDate(date)}: ${statusLabel[status]}`}
              className={cn(
                'aspect-square w-full max-w-9 rounded-md border-2',
                date === today && 'border-3',
                statusClasses[status],
              )}
            />
          </li>
        )
      })}
    </ol>
  )
}
