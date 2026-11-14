import type { HabitSummaryDto, HabitType, IsoDate } from '@habit-shaper/shared'
import { formatLongDate } from '../../lib/dates.ts'
import { Button } from '../atoms/Button.tsx'
import { Skeleton } from '../atoms/Skeleton.tsx'
import { Sticker } from '../atoms/Sticker.tsx'
import { EmptyState } from '../molecules/EmptyState.tsx'
import { HabitCard } from '../organisms/HabitCard.tsx'
import { LoadError } from '../molecules/LoadError.tsx'

const EMPTY_COPY: Record<HabitType, { title: string; body: string; cta: string }> = {
  build: {
    title: 'No habits to build yet.',
    body: 'Start small: five minutes of reading counts.',
    cta: '+ Add build habit',
  },
  break: {
    title: 'Nothing to break yet.',
    body: 'Pick one thing you want less of. Every clean day counts.',
    cta: '+ Add break habit',
  },
}

const countLabel = (habits: HabitSummaryDto[], type: HabitType) => {
  const count = habits.length
  const noun = `${count} habit${count === 1 ? '' : 's'}`
  if (type === 'break' || count === 0) return noun
  const left = habits.filter((habit) => !habit.loggedToday).length
  return left === 0 ? `${noun}, all done today` : `${noun}, ${left} left today`
}

export interface DashboardPageProps {
  today: IsoDate
  habits: HabitSummaryDto[] | undefined
  isLoading: boolean
  error?: string | undefined
  onRetry: () => void
  onToggleToday: (habit: HabitSummaryDto) => void
  pendingHabitIds?: ReadonlySet<number>
  onNewHabit: (type?: HabitType) => void
}

/** Today: build habits on the left, break habits on the right (stacked on mobile). */
export function DashboardPage({
  today,
  habits,
  isLoading,
  error,
  onRetry,
  onToggleToday,
  pendingHabitIds,
  onNewHabit,
}: DashboardPageProps) {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-bold tracking-widest text-muted uppercase">
            {formatLongDate(today)}
          </p>
          <h1 className="text-4xl leading-none font-extrabold tracking-tight uppercase sm:text-5xl">
            Today
          </h1>
        </div>
        <Button variant="primary" onClick={() => onNewHabit()}>
          + New habit
        </Button>
      </div>

      {error ? (
        <LoadError message={error} onRetry={onRetry} />
      ) : (
        <div className="grid gap-8 md:grid-cols-2">
          {(['build', 'break'] as const).map((type) => {
            const column = habits?.filter((habit) => habit.type === type) ?? []
            return (
              <section
                key={type}
                aria-label={`${type} habits`}
                className="grid content-start gap-5"
              >
                <h2 className="flex items-center gap-3 border-b-3 border-ink pb-2.5 font-extrabold">
                  <Sticker tone={type}>{type}</Sticker>
                  {isLoading ? '' : countLabel(column, type)}
                </h2>
                {isLoading ? (
                  <>
                    <Skeleton className="h-64" />
                    <Skeleton className="h-64" />
                  </>
                ) : column.length === 0 ? (
                  <EmptyState
                    title={EMPTY_COPY[type].title}
                    action={
                      <Button
                        variant={type === 'build' ? 'primary' : 'secondary'}
                        size="sm"
                        onClick={() => onNewHabit(type)}
                      >
                        {EMPTY_COPY[type].cta}
                      </Button>
                    }
                  >
                    {EMPTY_COPY[type].body}
                  </EmptyState>
                ) : (
                  <div className="stagger grid gap-5">
                    {column.map((habit) => (
                      <HabitCard
                        key={habit.id}
                        habit={habit}
                        today={today}
                        pending={pendingHabitIds?.has(habit.id) ?? false}
                        onToggleToday={() => onToggleToday(habit)}
                      />
                    ))}
                  </div>
                )}
              </section>
            )
          })}
        </div>
      )}
    </>
  )
}
