import type { HabitType, IsoDate, WeekStatDto } from '@habit-shaper/shared'
import { cn } from '../../lib/cn.ts'
import { formatDayMonth, formatPercent } from '../../lib/dates.ts'
import { ProgressBar } from '../molecules/ProgressBar.tsx'

const COLUMNS: Record<HabitType, [string, string, string]> = {
  build: ['Done', 'Missed', 'Rate'],
  break: ['Relapses', 'Clean days', 'Clean rate'],
}

/**
 * Weekly completion, newest week first. For build habits the middle column is the brief's
 * "days missed per week"; for break habits it is clean days.
 */
export function WeeklyStatsTable({
  weeks,
  type,
  today,
  loggedToday,
}: {
  weeks: WeekStatDto[]
  type: HabitType
  today: IsoDate
  loggedToday: boolean
}) {
  const [loggedLabel, unloggedLabel, rateLabel] = COLUMNS[type]

  return (
    <div className="overflow-x-auto">
      <table className="w-full sm:min-w-[30rem] border-collapse text-left tabular-nums">
        <thead>
          <tr className="border-b-3 border-ink text-xs tracking-wider uppercase">
            <th className="py-2.5 pr-2">Week of</th>
            <th className="px-2">{loggedLabel}</th>
            <th className="px-2">{unloggedLabel}</th>
            <th className="px-2">{rateLabel}</th>
            <th className="hidden w-2/5 pl-2 sm:table-cell">
              <span className="sr-only">Progress</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {weeks.map((week, index) => {
            const isCurrent = index === 0
            // In the current week, today is not "missed" yet for a build habit.
            const pendingToday =
              isCurrent && type === 'build' && !loggedToday && week.eligibleDays > 0
            const unlogged = week.unloggedDays - (pendingToday ? 1 : 0)
            const rate =
              type === 'build'
                ? week.rate
                : week.eligibleDays
                  ? week.unloggedDays / week.eligibleDays
                  : 0
            return (
              <tr
                key={week.weekStart}
                className={cn('border-b-2 border-ink/80', isCurrent && 'bg-primary-soft')}
              >
                <td className="py-2.5 pr-2 font-bold">
                  {formatDayMonth(week.weekStart)}
                  {isCurrent && week.weekStart <= today && (
                    <span className="ml-1.5 text-xs font-medium text-muted">(so far)</span>
                  )}
                </td>
                <td className="px-2 font-mono">{week.loggedDays}</td>
                <td className="px-2 font-mono">{unlogged}</td>
                <td className="px-2 font-mono">{formatPercent(rate)}</td>
                <td className="hidden py-2.5 pl-2 sm:table-cell">
                  <ProgressBar
                    percent={rate * 100}
                    label={`${rateLabel} for the week of ${formatDayMonth(week.weekStart)}`}
                  />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
