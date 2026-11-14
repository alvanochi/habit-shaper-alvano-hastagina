import { createFileRoute } from '@tanstack/react-router'
import { DashboardPage } from '../../components/pages/DashboardPage.tsx'
import { useDemoStore } from '../../demo/demo-store.ts'
import { localToday } from '../../lib/dates.ts'
import { toast } from '../../stores/toast.store.ts'
import { useUiStore } from '../../stores/ui.store.ts'

export const Route = createFileRoute('/_app/')({
  component: DashboardRoute,
})

function DashboardRoute() {
  const habits = useDemoStore((state) => state.habits)
  const toggleToday = useDemoStore((state) => state.toggleToday)
  const openModal = useUiStore((state) => state.openModal)
  const confirm = useUiStore((state) => state.confirm)

  return (
    <DashboardPage
      today={localToday()}
      habits={habits}
      isLoading={false}
      onRetry={() => {}}
      onNewHabit={(type) =>
        openModal({ kind: 'habit-form', ...(type ? { defaultType: type } : {}) })
      }
      onToggleToday={async (habit) => {
        if (habit.type === 'build') {
          toggleToday(habit.id)
          if (!habit.loggedToday)
            toast.success(`Nice. ${habit.name}: ${habit.streak.current + 1} day streak.`)
          return
        }
        if (habit.loggedToday) {
          toggleToday(habit.id)
          return
        }
        const ok = await confirm({
          title: 'Reset your clean streak?',
          message: `Your current streak (${habit.streak.current} days) goes back to 0. Your best is kept.`,
          confirmLabel: 'Yes, reset',
        })
        if (!ok) return
        toggleToday(habit.id)
        toast.success('Streak reset. Tomorrow is day 1.', {
          label: 'Undo',
          onClick: () => toggleToday(habit.id),
        })
      }}
    />
  )
}
