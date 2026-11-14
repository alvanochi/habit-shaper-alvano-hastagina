import { Outlet, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState, type ReactNode } from 'react'
import type { HabitType } from '@habit-shaper/shared'
import { HabitForm } from '../components/organisms/HabitForm.tsx'
import { GoalForm } from '../components/organisms/GoalForm.tsx'
import { Modal } from '../components/organisms/Modal.tsx'
import { AppLayout } from '../components/templates/AppLayout.tsx'
import { demoUser } from '../demo/demo-data.ts'
import { useDemoStore } from '../demo/demo-store.ts'
import { localToday } from '../lib/dates.ts'
import { toast } from '../stores/toast.store.ts'
import { useUiStore } from '../stores/ui.store.ts'

/** Signed-in shell: navbar, page outlet, and the habit / goal form modals any page can open. */
export const Route = createFileRoute('/_app')({
  component: AppShell,
})

function AppShell() {
  const navigate = useNavigate()
  return (
    <AppLayout
      email={demoUser.email}
      onLogout={() => {
        toast.info('Logged out (demo).')
        void navigate({ to: '/login' })
      }}
    >
      <Outlet />
      <HabitFormModal />
      <GoalFormModal />
    </AppLayout>
  )
}

function HabitFormModal() {
  const modal = useUiStore((state) => state.modal)
  const closeModal = useUiStore((state) => state.closeModal)
  const habits = useDemoStore((state) => state.habits)
  const saveHabit = useDemoStore((state) => state.saveHabit)
  if (modal?.kind !== 'habit-form') return null

  const habit = habits.find((h) => h.id === modal.habitId)
  return (
    <HabitFormDialog
      key={habit?.id ?? 'new'}
      initialType={habit?.type ?? modal.defaultType ?? 'build'}
      title={habit ? 'Edit habit' : 'New habit'}
      onClose={closeModal}
    >
      {(onTypeChange, type) => (
        <HabitForm
          {...(habit ? { habit } : {})}
          defaultType={type}
          onTypeChange={onTypeChange}
          today={localToday()}
          onCancel={closeModal}
          onSubmit={async (values) => {
            saveHabit(values, habit?.id)
            closeModal()
            toast.success(habit ? 'Habit updated.' : `Habit "${values.name}" created.`)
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
  const habits = useDemoStore((state) => state.habits)
  const goals = useDemoStore((state) => state.goals)
  const saveGoal = useDemoStore((state) => state.saveGoal)
  if (modal?.kind !== 'goal-form') return null

  const goal = goals.find((g) => g.id === modal.goalId)
  return (
    <Modal open onClose={closeModal} title={goal ? 'Edit goal' : 'New goal'}>
      <GoalForm
        {...(goal ? { goal } : {})}
        habits={habits}
        onCancel={closeModal}
        onSubmit={async (values) => {
          saveGoal(values, goal?.id)
          closeModal()
          toast.success(goal ? 'Goal updated.' : 'Goal created.')
        }}
      />
    </Modal>
  )
}
