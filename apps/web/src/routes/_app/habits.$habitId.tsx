import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { HabitDetailPage } from '../../components/pages/HabitDetailPage.tsx'
import { habitQueryOptions, useDeleteHabit, useHabit } from '../../hooks/useHabits.ts'
import { ApiError, errorMessage } from '../../lib/api-client.ts'
import { localToday } from '../../lib/dates.ts'
import { toast } from '../../stores/toast.store.ts'
import { useUiStore } from '../../stores/ui.store.ts'

export const Route = createFileRoute('/_app/habits/$habitId')({
  loader: ({ context, params }) =>
    void context.queryClient.prefetchQuery(habitQueryOptions(Number(params.habitId))),
  component: HabitDetailRoute,
})

const loadErrorMessage = (error: unknown) =>
  error instanceof ApiError && (error.status === 404 || error.status === 422)
    ? 'This habit does not exist or was deleted.'
    : errorMessage(error)

function HabitDetailRoute() {
  const id = Number(Route.useParams().habitId)
  const navigate = useNavigate()
  const habit = useHabit(id)
  const deleteHabit = useDeleteHabit()
  const openModal = useUiStore((state) => state.openModal)
  const confirm = useUiStore((state) => state.confirm)

  return (
    <HabitDetailPage
      today={localToday()}
      habit={habit.data}
      isLoading={habit.isPending}
      error={habit.isError ? loadErrorMessage(habit.error) : undefined}
      onRetry={() => void habit.refetch()}
      onEdit={() => openModal({ kind: 'habit-form', habitId: id })}
      onDelete={async () => {
        if (!habit.data) return
        const ok = await confirm({
          title: 'Delete this habit?',
          message: `"${habit.data.name}", its history and any goals linked to it will be deleted.`,
          confirmLabel: 'Delete habit',
        })
        if (!ok) return
        deleteHabit.mutate(id, {
          onSuccess: () => {
            toast.success('Habit deleted.')
            void navigate({ to: '/' })
          },
        })
      }}
    />
  )
}
