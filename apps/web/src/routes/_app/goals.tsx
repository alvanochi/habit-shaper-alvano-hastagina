import { createFileRoute } from '@tanstack/react-router'
import { GoalsPage } from '../../components/pages/GoalsPage.tsx'
import { useDemoStore } from '../../demo/demo-store.ts'
import { toast } from '../../stores/toast.store.ts'
import { useUiStore } from '../../stores/ui.store.ts'

export const Route = createFileRoute('/_app/goals')({
  component: GoalsRoute,
})

function GoalsRoute() {
  const goals = useDemoStore((state) => state.goals)
  const hasHabits = useDemoStore((state) => state.habits.length > 0)
  const deleteGoal = useDemoStore((state) => state.deleteGoal)
  const openModal = useUiStore((state) => state.openModal)
  const confirm = useUiStore((state) => state.confirm)

  return (
    <GoalsPage
      goals={goals}
      hasHabits={hasHabits}
      isLoading={false}
      onRetry={() => {}}
      onNewGoal={() => openModal({ kind: 'goal-form' })}
      onEditGoal={(goal) => openModal({ kind: 'goal-form', goalId: goal.id })}
      onDeleteGoal={async (goal) => {
        const ok = await confirm({
          title: 'Delete this goal?',
          message: `"${goal.title}" will be removed. The habit and its streak stay.`,
          confirmLabel: 'Delete goal',
        })
        if (!ok) return
        deleteGoal(goal.id)
        toast.success('Goal deleted.')
      }}
    />
  )
}
