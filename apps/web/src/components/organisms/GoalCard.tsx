import type { GoalDto } from '@habit-shaper/shared'
import { formatShortDate } from '../../lib/dates.ts'
import { Button } from '../atoms/Button.tsx'
import { Card } from '../atoms/Card.tsx'
import { Sticker } from '../atoms/Sticker.tsx'
import { ProgressBar } from '../molecules/ProgressBar.tsx'

export function GoalCard({
  goal,
  onEdit,
  onDelete,
}: {
  goal: GoalDto
  onEdit: () => void
  onDelete: () => void
}) {
  const { achieved, currentDays, targetDays, percent } = goal.progress
  const unit = goal.habit.type === 'build' ? 'days done in a row' : 'clean days'

  return (
    <Card as="article" tone={achieved ? 'success' : 'surface'} interactive className="grid gap-3">
      <div className="flex items-start justify-between gap-3">
        <h3 className="min-w-0 text-xl font-bold break-words">{goal.title}</h3>
        {achieved ? (
          <Sticker tone="neutral">Achieved</Sticker>
        ) : (
          <Sticker tone={goal.habit.type}>{goal.habit.type}</Sticker>
        )}
      </div>
      <p className={achieved ? '' : 'text-sm text-muted'}>Linked to {goal.habit.name}</p>
      <ProgressBar
        percent={percent}
        label={`${goal.title} progress`}
        {...(achieved ? { fillClass: 'bg-ink' } : {})}
      />
      <p className="font-mono text-sm">
        {Math.min(currentDays, targetDays)} / {targetDays} {unit}
      </p>
      <p className={achieved ? 'text-sm' : 'text-sm text-muted'}>
        {goal.deadline ? `Deadline ${formatShortDate(goal.deadline)}` : 'No deadline'}
      </p>
      <div className="flex flex-wrap justify-end gap-2.5">
        <Button size="sm" onClick={onEdit}>
          Edit
        </Button>
        <Button size="sm" variant="danger" onClick={onDelete}>
          Delete
        </Button>
      </div>
    </Card>
  )
}
