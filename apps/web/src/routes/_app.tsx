import { Outlet, createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { useState, type ReactNode } from 'react'
import type { HabitType } from '@habit-shaper/shared'
import { GoalForm } from '../components/organisms/GoalForm.tsx'
import { HabitForm } from '../components/organisms/HabitForm.tsx'
import { Modal } from '../components/organisms/Modal.tsx'
import { AppLayout } from '../components/templates/AppLayout.tsx'
import { meQueryOptions, useLogout, useMe } from '../hooks/useAuth.ts'
import { useCreateGoal, useGoals, useUpdateGoal } from '../hooks/useGoals.ts'
import { useCreateHabit, useHabits, useUpdateHabit } from '../hooks/useHabits.ts'
import { ApiError } from '../lib/api-client.ts'
import { localToday } from '../lib/dates.ts'
import { toast } from '../stores/toast.store.ts'
import { useUiStore } from '../stores/ui.store.ts'

/** Signed-in shell. The guard runs before any page: no session means the login page. */
export const Route = createFileRoute('/_app')({
  beforeLoad: async ({ context, location }) => {
    try {
      return { user: await context.queryClient.ensureQueryData(meQueryOptions) }
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        throw redirect({ to: '/login', search: { redirect: location.href } })
      }
      throw error
    }
  },
  component: AppShell,
})

function AppShell() {
  const navigate = useNavigate()
  const { user: initialUser } = Route.useRouteContext()
  const user = useMe().data ?? initialUser
  const logout = useLogout()

  return (
    <AppLayout
      email={user.email}
      loggingOut={logout.isPending}
      onLogout={() =>
        logout.mutate(undefined, {
          onSettled: () => void navigate({ to: '/login' }),
        })
      }
    >
      <Outlet />
      <HabitFormModal />
      <GoalFormModal />
    </AppLayout>
  )
}

/** Field errors from a 422 / 409 go back into the form; anything else is already a toast. */
const fieldErrorsOf = (error: unknown) =>
  error instanceof ApiError && Object.keys(error.details).length > 0 ? error.details : undefined

function HabitFormModal() {
  const modal = useUiStore((state) => state.modal)
  const closeModal = useUiStore((state) => state.closeModal)
  const habits = useHabits().data ?? []
  const createHabit = useCreateHabit()
  const updateHabit = useUpdateHabit()
  if (modal?.kind !== 'habit-form') return null

  const habit = habits.find((h) => h.id === modal.habitId)
  const serverErrors = fieldErrorsOf(habit ? updateHabit.error : createHabit.error)
  const close = () => {
    createHabit.reset()
    updateHabit.reset()
    closeModal()
  }

  return (
    <HabitFormDialog
      key={habit?.id ?? 'new'}
      initialType={habit?.type ?? modal.defaultType ?? 'build'}
      title={habit ? 'Edit habit' : 'New habit'}
      onClose={close}
    >
      {(onTypeChange, type) => (
        <HabitForm
          {...(habit ? { habit } : {})}
          {...(serverErrors ? { serverErrors } : {})}
          defaultType={type}
          onTypeChange={onTypeChange}
          today={localToday()}
          onCancel={close}
          onSubmit={async (values) => {
            try {
              if (habit) {
                // Type is immutable on the server, so only the editable fields are sent.
                const { name, description, startDate } = values
                await updateHabit.mutateAsync({
                  id: habit.id,
                  input: { name, description, startDate },
                })
                toast.success('Habit updated.')
              } else {
                await createHabit.mutateAsync(values)
                toast.success(`Habit "${values.name}" created.`)
              }
              close()
            } catch {
              // Shown by the form (field errors) or by the global toast (anything else).
            }
          }}
        />
      )}
    </HabitFormDialog>
  )
}

/** Modal whose accent follows the build / break switch inside the form. */
function HabitFormDialog({
  initialType,
  title,
  onClose,
  children,
}: {
  initialType: HabitType
  title: string
  onClose: () => void
  children: (onTypeChange: (type: HabitType) => void, initialType: HabitType) => ReactNode
}) {
  const [type, setType] = useState(initialType)
  return (
    <Modal open onClose={onClose} title={title} accent={type}>
      {children(setType, initialType)}
    </Modal>
  )
}

function GoalFormModal() {
  const modal = useUiStore((state) => state.modal)
  const closeModal = useUiStore((state) => state.closeModal)
  const habits = useHabits().data ?? []
  const goals = useGoals().data ?? []
  const createGoal = useCreateGoal()
  const updateGoal = useUpdateGoal()
  if (modal?.kind !== 'goal-form') return null

  const goal = goals.find((g) => g.id === modal.goalId)
  const serverErrors = fieldErrorsOf(goal ? updateGoal.error : createGoal.error)
  const close = () => {
    createGoal.reset()
    updateGoal.reset()
    closeModal()
  }

  return (
    <Modal open onClose={close} title={goal ? 'Edit goal' : 'New goal'}>
      <GoalForm
        {...(goal ? { goal } : {})}
        {...(serverErrors ? { serverErrors } : {})}
        habits={habits}
        onCancel={close}
        onSubmit={async (values) => {
          try {
            if (goal) {
              await updateGoal.mutateAsync({ id: goal.id, input: values })
              toast.success('Goal updated.')
            } else {
              await createGoal.mutateAsync(values)
              toast.success('Goal created.')
            }
            close()
          } catch {
            // Shown by the form (field errors) or by the global toast (anything else).
          }
        }}
      />
    </Modal>
  )
}
