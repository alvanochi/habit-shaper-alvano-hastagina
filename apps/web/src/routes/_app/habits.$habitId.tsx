import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { HabitDetailPage } from '../../components/pages/HabitDetailPage.tsx'
import { useDemoStore } from '../../demo/demo-store.ts'
import { localToday } from '../../lib/dates.ts'
import { toast } from '../../stores/toast.store.ts'
import { useUiStore } from '../../stores/ui.store.ts'

export const Route = createFileRoute('/_app/habits/$habitId')({
  component: HabitDetailRoute,
})

function HabitDetailRoute() {
  const { habitId } = Route.useParams()
  const navigate = useNavigate()
  const habit = useDemoStore((state) => state.habits.find((h) => h.id === Number(habitId)))
  const deleteHabit = useDemoStore((state) => state.deleteHabit)
  const openModal = useUiStore((state) => state.openModal)
  const confirm = useUiStore((state) => state.confirm)

  return (
    <HabitDetailPage
      today={localToday()}
      habit={habit}
      isLoading={false}
      error={habit ? undefined : 'This habit does not exist or was deleted.'}
      onRetry={() => void navigate({ to: '/' })}
      onEdit={() => habit && openModal({ kind: 'habit-form', habitId: habit.id })}
      onDelete={async () => {
        if (!habit) return
        const ok = await confirm({
          title: 'Delete this habit?',
          message: `"${habit.name}", its history and any goals linked to it will be deleted.`,
          confirmLabel: 'Delete habit',
        })
        if (!ok) return
        deleteHabit(habit.id)
        toast.success('Habit deleted.')
        void navigate({ to: '/' })
      }}
    />
  )
}
