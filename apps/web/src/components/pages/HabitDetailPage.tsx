import { Link } from '@tanstack/react-router'
import type { HabitDetailDto, IsoDate } from '@habit-shaper/shared'
import { formatShortDate } from '../../lib/dates.ts'
import { Button } from '../atoms/Button.tsx'
import { Card } from '../atoms/Card.tsx'
import { Skeleton } from '../atoms/Skeleton.tsx'
import { Sticker } from '../atoms/Sticker.tsx'
import { LoadError } from '../molecules/LoadError.tsx'
import { StatTile } from '../molecules/StatTile.tsx'
import { HabitHistoryGrid } from '../organisms/HabitHistoryGrid.tsx'
import { WeeklyStatsTable } from '../organisms/WeeklyStatsTable.tsx'

export interface HabitDetailPageProps {
  today: IsoDate
  habit: HabitDetailDto | undefined
  isLoading: boolean
  error?: string | undefined
  onRetry: () => void
  onEdit: () => void
  onDelete: () => void
}

function BackLink() {
  return (
    <Link to="/" className="w-fit text-sm font-bold underline decoration-2 underline-offset-4">
      Back to today
    </Link>
  )
}

export function HabitDetailPage({
  today,
  habit,
  isLoading,
  error,
  onRetry,
  onEdit,
  onDelete,
}: HabitDetailPageProps) {
  if (error) {
    return (
      <>
        <BackLink />
        <LoadError message={error} onRetry={onRetry} />
      </>
    )
  }
  if (isLoading || !habit) {
    return (
      <>
        <BackLink />
        <Skeleton className="h-24" />
        <div className="grid gap-5 sm:grid-cols-3">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
        <Skeleton className="h-72" />
      </>
    )
  }

  const isBuild = habit.type === 'build'
  const missedThisWeek = habit.thisWeek.unloggedDays - (isBuild && !habit.loggedToday ? 1 : 0)
  const relapsesInWindow = habit.weeks.reduce((sum, week) => sum + week.loggedDays, 0)

  return (
    <>
      <BackLink />
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid min-w-0 gap-2">
          <Sticker tone={habit.type} className="justify-self-start">
            {habit.type}
          </Sticker>
          <h1 className="text-4xl leading-none font-extrabold tracking-tight break-words uppercase sm:text-5xl">
            {habit.name}
          </h1>
          <p className="text-sm text-muted">Since {formatShortDate(habit.startDate)}</p>
          {habit.description && <p className="max-w-[60ch]">{habit.description}</p>}
        </div>
        <div className="flex gap-3">
          <Button onClick={onEdit}>Edit</Button>
          <Button variant="danger" onClick={onDelete}>
            Delete
          </Button>
        </div>
      </header>

      <div className="stagger grid gap-5 sm:grid-cols-3">
        {isBuild ? (
          <>
            <StatTile featured label="Current streak" value={habit.streak.current} unit="days" />
            <StatTile label="Longest streak" value={habit.streak.longest} unit="days" />
            <StatTile label="This week" value={missedThisWeek} unit="missed so far" />
          </>
        ) : (
          <>
            <StatTile featured label="Clean now" value={habit.streak.current} unit="days" />
            <StatTile label="Longest clean" value={habit.streak.longest} unit="days" />
            <StatTile
              label="Relapses"
              value={relapsesInWindow}
              unit={`in the last ${habit.weeks.length} weeks`}
            />
          </>
        )}
      </div>

      <Card className="grid gap-4">
        <h2 className="text-xs font-bold tracking-widest text-muted uppercase">
          Last {habit.weeks.length} week{habit.weeks.length === 1 ? '' : 's'}
        </h2>
        <HabitHistoryGrid
          weeks={habit.weeks}
          logs={habit.logs}
          startDate={habit.startDate}
          today={today}
          type={habit.type}
        />
      </Card>

      <Card className="grid gap-4">
        <h2 className="text-xs font-bold tracking-widest text-muted uppercase">
          {isBuild ? 'Weekly completion' : 'Weekly clean days'}
        </h2>
        <WeeklyStatsTable
          weeks={habit.weeks}
          type={habit.type}
          today={today}
          loggedToday={habit.loggedToday}
        />
      </Card>
    </>
  )
}
