import { useQueryClient } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import type { HabitSummaryDto } from '@habit-shaper/shared'
import { DashboardPage } from '../../components/pages/DashboardPage.tsx'
import {
  habitsQueryOptions,
  useHabits,
  useTogglingHabitIds,
  useToggleToday,
} from '../../hooks/useHabits.ts'
import { errorMessage } from '../../lib/api-client.ts'
import { localToday } from '../../lib/dates.ts'
import { queryKeys } from '../../lib/query-client.ts'
import { toast } from '../../stores/toast.store.ts'
import { useUiStore } from '../../stores/ui.store.ts'

export const Route = createFileRoute('/_app/')({
  // Start fetching while the route resolves; the page shows skeletons until data arrives.
  loader: ({ context }) => void context.queryClient.prefetchQuery(habitsQueryOptions),
  component: DashboardRoute,
})

function DashboardRoute() {
  const habits = useHabits()
  const toggle = useToggleToday()
  const pendingHabitIds = useTogglingHabitIds()
  const queryClient = useQueryClient()
  const openModal = useUiStore((state) => state.openModal)
  const confirm = useUiStore((state) => state.confirm)
  const today = localToday()

  const latest = (id: number) =>
    queryClient
      .getQueryData<HabitSummaryDto[]>(queryKeys.habitList)
      ?.find((habit) => habit.id === id)

  const onToggleToday = async (habit: HabitSummaryDto) => {
    if (habit.type === 'build') {
      const fresh = await toggle.mutateAsync({ habit, today }).catch(() => null)
      if (fresh?.loggedToday)
        toast.success(`Nice. ${fresh.name}: ${fresh.streak.current} day streak.`)
      return
    }

    if (habit.loggedToday) {
      toggle.mutate({ habit, today })
      return
    }
    const ok = await confirm({
      title: 'Reset your clean streak?',
      message: `Your current streak (${habit.streak.current} days) goes back to 0. Your best is kept.`,
      confirmLabel: 'Yes, reset',
    })
    if (!ok) return
    const cleanBefore = habit.streak.current
    const fresh = await toggle.mutateAsync({ habit, today }).catch(() => null)
    if (!fresh) return
    toast.success('Streak reset. Tomorrow is day 1.', {
      label: 'Undo',
      onClick: () => {
        const relapsed = latest(habit.id)
        if (relapsed?.loggedToday)
          toggle.mutate({ habit: relapsed, today, previousCleanStreak: cleanBefore })
      },
    })
  }

  return (
    <DashboardPage
      today={today}
      habits={habits.data}
      isLoading={habits.isPending}
      error={habits.isError ? errorMessage(habits.error) : undefined}
      onRetry={() => void habits.refetch()}
      pendingHabitIds={pendingHabitIds}
      onNewHabit={(type) =>
        openModal({ kind: 'habit-form', ...(type ? { defaultType: type } : {}) })
      }
      onToggleToday={(habit) => void onToggleToday(habit)}
    />
  )
}
