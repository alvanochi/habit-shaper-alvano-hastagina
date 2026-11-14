import { Link } from '@tanstack/react-router'
import type { GoalDto } from '@habit-shaper/shared'
import { Button } from '../atoms/Button.tsx'
import { Skeleton } from '../atoms/Skeleton.tsx'
import { EmptyState } from '../molecules/EmptyState.tsx'
import { LoadError } from '../molecules/LoadError.tsx'
import { GoalCard } from '../organisms/GoalCard.tsx'

export interface GoalsPageProps {
  goals: GoalDto[] | undefined
  hasHabits: boolean
  isLoading: boolean
  error?: string | undefined
  onRetry: () => void
  onNewGoal: () => void
  onEditGoal: (goal: GoalDto) => void
  onDeleteGoal: (goal: GoalDto) => void
}

export function GoalsPage({
  goals,
  hasHabits,
  isLoading,
  error,
  onRetry,
  onNewGoal,
  onEditGoal,
  onDeleteGoal,
}: GoalsPageProps) {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-bold tracking-widest text-muted uppercase">Long game</p>
          <h1 className="text-4xl leading-none font-extrabold tracking-tight uppercase sm:text-5xl">
            Goals
          </h1>
        </div>
        <Button variant="primary" onClick={onNewGoal} disabled={!hasHabits}>
          + New goal
        </Button>
      </div>

      {error ? (
        <LoadError message={error} onRetry={onRetry} />
      ) : isLoading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-60" />
          <Skeleton className="h-60" />
          <Skeleton className="h-60" />
        </div>
      ) : !hasHabits ? (
        <EmptyState
          title="Create a habit first."
          action={
            <Link to="/" className="font-bold underline decoration-3 underline-offset-4">
              Go to today
            </Link>
          }
        >
          Every goal is linked to a habit, so its progress can follow your streak.
        </EmptyState>
      ) : goals?.length ? (
        <div className="stagger grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {goals.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              onEdit={() => onEditGoal(goal)}
              onDelete={() => onDeleteGoal(goal)}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          title="No goals yet."
          action={
            <Button variant="primary" size="sm" onClick={onNewGoal}>
              + Add a goal
            </Button>
          }
        >
          Give a habit a finish line, like 30 days of reading or 90 clean days.
        </EmptyState>
      )}
    </>
  )
}
