import { fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { habitFixture, renderWithRouter } from '../../test/render.tsx'
import { GoalForm } from '../organisms/GoalForm.tsx'
import { HabitForm } from '../organisms/HabitForm.tsx'
import { RegisterPage } from './AuthPage.tsx'
import { DashboardPage } from './DashboardPage.tsx'
import { GoalsPage } from './GoalsPage.tsx'

const dashboardProps = {
  today: '2026-11-13',
  isLoading: false,
  onRetry: () => {},
  onToggleToday: () => {},
  onNewHabit: () => {},
}

describe('DashboardPage', () => {
  it('splits habits into build and break columns with progress for today', async () => {
    await renderWithRouter(
      <DashboardPage
        {...dashboardProps}
        habits={[
          habitFixture({ id: 1, name: 'Read', loggedToday: true }),
          habitFixture({ id: 2, name: 'Meditate' }),
          habitFixture({ id: 3, name: 'Smoking', type: 'break' }),
        ]}
      />,
    )
    expect(screen.getByRole('heading', { name: 'Today' })).toBeTruthy()
    expect(screen.getByText('Friday, 13 November')).toBeTruthy()
    expect(screen.getByText('2 habits, 1 left today')).toBeTruthy()
    expect(screen.getByText('1 habit')).toBeTruthy()
  })

  it('offers a typed call to action in an empty column', async () => {
    const onNewHabit = vi.fn()
    await renderWithRouter(
      <DashboardPage {...dashboardProps} habits={[habitFixture()]} onNewHabit={onNewHabit} />,
    )
    fireEvent.click(screen.getByRole('button', { name: '+ Add break habit' }))
    expect(onNewHabit).toHaveBeenCalledWith('break')
  })

  it('shows a retry instead of a blank page when loading fails', async () => {
    const onRetry = vi.fn()
    await renderWithRouter(
      <DashboardPage
        {...dashboardProps}
        habits={undefined}
        error="Cannot reach the server."
        onRetry={onRetry}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalledOnce()
  })
})

describe('GoalsPage', () => {
  it('asks for a habit first when there is none', async () => {
    await renderWithRouter(
      <GoalsPage
        goals={[]}
        hasHabits={false}
        isLoading={false}
        onRetry={() => {}}
        onNewGoal={() => {}}
        onEditGoal={() => {}}
        onDeleteGoal={() => {}}
      />,
    )
    expect(screen.getByText('Create a habit first.')).toBeTruthy()
    expect(screen.getByRole('button', { name: '+ New goal' }).hasAttribute('disabled')).toBe(true)
  })
})

describe('HabitForm', () => {
  it('blocks an empty name and submits clean values', async () => {
    const onSubmit = vi.fn(async () => {})
    await renderWithRouter(<HabitForm today="2026-11-13" onSubmit={onSubmit} onCancel={() => {}} />)

    fireEvent.click(screen.getByRole('button', { name: 'Save habit' }))
    expect(await screen.findByText('Give the habit a name.')).toBeTruthy()
    expect(onSubmit).not.toHaveBeenCalled()

    fireEvent.change(screen.getByLabelText('Name'), { target: { value: '  Run 5k ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Break a habit' }))
    expect(screen.getByText('Your first clean day. It counts as day 1.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Save habit' }))

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        name: 'Run 5k',
        description: null,
        type: 'break',
        startDate: '2026-11-13',
      }),
    )
  })

  it('locks the type when editing and shows server errors', async () => {
    await renderWithRouter(
      <HabitForm
        habit={habitFixture()}
        today="2026-11-13"
        serverErrors={{
          startDate: ['There are logs on 2026-11-02; the start date must be on or before it.'],
        }}
        onSubmit={async () => {}}
        onCancel={() => {}}
      />,
    )
    expect(screen.getByRole('button', { name: 'Build a habit' }).hasAttribute('disabled')).toBe(
      true,
    )
    expect(screen.getByText(/There are logs on 2026-11-02/)).toBeTruthy()
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('Read 20 pages')
  })
})

describe('GoalForm', () => {
  it('submits numbers and a null deadline', async () => {
    const onSubmit = vi.fn(async () => {})
    await renderWithRouter(
      <GoalForm
        habits={[habitFixture({ id: 4, name: 'Read' })]}
        onSubmit={onSubmit}
        onCancel={() => {}}
      />,
    )
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: '30 days' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save goal' }))
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        title: '30 days',
        habitId: 4,
        targetDays: 30,
        deadline: null,
      }),
    )
  })
})

describe('RegisterPage', () => {
  it('checks that both passwords match before submitting', async () => {
    const onSubmit = vi.fn(async () => {})
    await renderWithRouter(<RegisterPage onSubmit={onSubmit} />)
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'me@example.com' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'correct-horse' } })
    fireEvent.change(screen.getByLabelText('Confirm password'), {
      target: { value: 'correct-hose' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByText('Passwords do not match.')).toBeTruthy()
    expect(onSubmit).not.toHaveBeenCalled()

    fireEvent.change(screen.getByLabelText('Confirm password'), {
      target: { value: 'correct-horse' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({ email: 'me@example.com', password: 'correct-horse' }),
    )
  })
})
