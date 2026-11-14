import { createFileRoute } from '@tanstack/react-router'
import { GoalsPage } from '../../components/pages/GoalsPage.tsx'
import { goalsQueryOptions, useDeleteGoal, useGoals } from '../../hooks/useGoals.ts'
import { habitsQueryOptions, useHabits } from '../../hooks/useHabits.ts'
import { errorMessage } from '../../lib/api-client.ts'
import { toast } from '../../stores/toast.store.ts'
import { useUiStore } from '../../stores/ui.store.ts'

export const Route = createFileRoute('/_app/goals')({
  loader: ({ context }) => {
    void context.queryClient.prefetchQuery(goalsQueryOptions)
    void context.queryClient.prefetchQuery(habitsQueryOptions)
  },
  component: GoalsRoute,
})

function GoalsRoute() {
  const goals = useGoals()
  const habits = useHabits()
  const deleteGoal = useDeleteGoal()
  const openModal = useUiStore((state) => state.openModal)
  const confirm = useUiStore((state) => state.confirm)
  const failed = goals.isError ? goals.error : habits.isError ? habits.error : null

  return (
    <GoalsPage
      goals={goals.data}
      hasHabits={(habits.data?.length ?? 0) > 0}
      isLoading={goals.isPending || habits.isPending}
      error={failed ? errorMessage(failed) : undefined}
      onRetry={() => {
        void goals.refetch()
        void habits.refetch()
      }}
      onNewGoal={() => openModal({ kind: 'goal-form' })}
      onEditGoal={(goal) => openModal({ kind: 'goal-form', goalId: goal.id })}
      onDeleteGoal={async (goal) => {
        const ok = await confirm({
          title: 'Delete this goal?',
          message: `"${goal.title}" will be removed. The habit and its streak stay.`,
          confirmLabel: 'Delete goal',
        })
        if (!ok) return
        deleteGoal.mutate(goal.id, { onSuccess: () => toast.success('Goal deleted.') })
      }}
    />
  )
}
