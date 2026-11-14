import { Link } from '@tanstack/react-router'
import type { HabitSummaryDto, IsoDate } from '@habit-shaper/shared'
import { burst } from '../../lib/burst.ts'
import { Button } from '../atoms/Button.tsx'
import { Card } from '../atoms/Card.tsx'
import { Sticker } from '../atoms/Sticker.tsx'
import { StreakCounter } from '../molecules/StreakCounter.tsx'
import { WeekStrip } from '../molecules/WeekStrip.tsx'

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`

/**
 * One habit on the dashboard.
 * build: streak, week strip, missed days, "Mark done" toggle (bursts on completion).
 * break: big clean-day counter, week strip of relapses, "I relapsed" button.
 */
export function HabitCard({
  habit,
  today,
  onToggleToday,
  pending = false,
}: {
  habit: HabitSummaryDto
  today: IsoDate
  /** build: mark/unmark today. break: record/undo today's relapse. */
  onToggleToday: () => void
  pending?: boolean
}) {
  const isBuild = habit.type === 'build'
  // Today is not "missed" until the day is over.
  const missedThisWeek = habit.thisWeek.unloggedDays - (isBuild && !habit.loggedToday ? 1 : 0)

  return (
    <Card as="article" tone={isBuild ? 'build' : 'break'} interactive className="grid gap-4">
      <div className="flex items-start justify-between gap-3">
        <h3 className="min-w-0 text-xl font-bold break-words">
          <Link
            to="/habits/$habitId"
            params={{ habitId: String(habit.id) }}
            className="bg-[linear-gradient(var(--color-ink),var(--color-ink))] bg-[length:0_3px] bg-left-bottom bg-no-repeat transition-[background-size] duration-200 hover:bg-[length:100%_3px]"
          >
            {habit.name}
          </Link>
        </h3>
        <Sticker tone={habit.type}>{habit.type}</Sticker>
      </div>

      {isBuild ? (
        <p className="flex flex-wrap items-baseline gap-x-2.5">
          <StreakCounter value={habit.streak.current} className="text-4xl" />
          <span>day streak</span>
          <span className="text-sm text-muted">best {habit.streak.longest}</span>
        </p>
      ) : (
        <p className="grid justify-items-center gap-1 py-1 text-center">
          <span className="flex items-baseline gap-3 font-mono text-5xl font-bold tracking-tight">
            DAY <StreakCounter value={habit.streak.current} />
          </span>
          <span className="font-extrabold tracking-[0.14em]">CLEAN</span>
          <span className="text-sm text-muted">best {plural(habit.streak.longest, 'day')}</span>
        </p>
      )}

      <WeekStrip
        weekStart={habit.thisWeek.weekStart}
        loggedDates={habit.thisWeek.loggedDates}
        startDate={habit.startDate}
        today={today}
        type={habit.type}
      />

      <p className="text-sm text-muted">
        {isBuild
          ? `${plural(missedThisWeek, 'missed day')} this week`
          : `${plural(habit.thisWeek.loggedDays, 'relapse')} this week`}
      </p>

      {isBuild ? (
        <Button
          block
          variant={habit.loggedToday ? 'success' : 'primary'}
          aria-pressed={habit.loggedToday}
          disabled={pending}
          onClick={(event) => {
            if (!habit.loggedToday) burst(event.currentTarget)
            onToggleToday()
          }}
        >
          {habit.loggedToday ? 'Done today' : 'Mark done'}
        </Button>
      ) : (
        <Button
          block
          variant={habit.loggedToday ? 'neutral' : 'secondary'}
          disabled={pending}
          onClick={onToggleToday}
        >
          {habit.loggedToday ? 'Undo relapse' : 'I relapsed'}
        </Button>
      )}
    </Card>
  )
}
