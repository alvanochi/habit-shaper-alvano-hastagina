import type { HabitType, IsoDate, WeekStatDto } from '@habit-shaper/shared'
import { cn } from '../../lib/cn.ts'
import { formatDayMonth, formatShortDate, weekDays } from '../../lib/dates.ts'
import { dayStatus, type DayStatus } from '../molecules/WeekStrip.tsx'

const cellClasses: Record<DayStatus, string> = {
  inactive: 'border-ink/20 bg-transparent',
  done: 'border-ink bg-success shadow-brutal-sm',
  missed:
    'border-ink bg-[repeating-linear-gradient(45deg,var(--color-surface)_0_4px,#e9dfd3_4px_8px)]',
  pending: 'border-ink border-dashed bg-surface',
  clean: 'border-ink bg-secondary',
  relapse: 'border-ink bg-danger shadow-brutal-sm',
}

const LEGEND: Record<HabitType, { status: DayStatus; label: string }[]> = {
  build: [
    { status: 'done', label: 'done' },
    { status: 'missed', label: 'missed' },
    { status: 'pending', label: 'today' },
  ],
  break: [
    { status: 'clean', label: 'clean' },
    { status: 'relapse', label: 'relapse' },
  ],
}

/** One row per week (oldest at the top), one cell per day, cells spring in one after another. */
export function HabitHistoryGrid({
  weeks,
  logs,
  startDate,
  today,
  type,
}: {
  weeks: WeekStatDto[]
  logs: IsoDate[]
  startDate: IsoDate
  today: IsoDate
  type: HabitType
}) {
  const logged = new Set(logs)
  const oldestFirst = [...weeks].reverse()

  return (
    <div className="grid gap-3">
      <div className="overflow-x-auto">
        <table className="border-separate border-spacing-1.5">
          <thead>
            <tr>
              <th className="sr-only">Week of</th>
              {weekDays(today).map(({ label }, index) => (
                <th key={index} className="text-xs font-bold text-muted">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {oldestFirst.map((week, row) => (
              <tr key={week.weekStart}>
                <th
                  scope="row"
                  className="pr-2 text-left font-mono text-xs font-bold whitespace-nowrap text-muted"
                >
                  {formatDayMonth(week.weekStart)}
                </th>
                {weekDays(week.weekStart).map(({ date }, column) => {
                  const status = dayStatus(date, { logged, startDate, today, type })
                  return (
                    <td key={date}>
                      <span
                        data-status={status}
                        title={`${formatShortDate(date)}: ${status}`}
                        className={cn(
                          'block size-7 rounded-md border-2',
                          status !== 'inactive' && 'animate-fill',
                          cellClasses[status],
                        )}
                        style={{ animationDelay: `${(row * 7 + column) * 12}ms` }}
                      />
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="flex flex-wrap gap-4 text-sm text-muted">
        {LEGEND[type].map(({ status, label }) => (
          <li key={status} className="flex items-center gap-2">
            <span className={cn('block size-4 rounded border-2', cellClasses[status])} />
            {label}
          </li>
        ))}
      </ul>
    </div>
  )
}
