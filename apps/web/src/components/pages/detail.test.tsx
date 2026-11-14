import { fireEvent, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { GoalDto, HabitDetailDto } from '@habit-shaper/shared'
import { habitFixture, renderWithRouter } from '../../test/render.tsx'
import { AppLayout } from '../templates/AppLayout.tsx'
import { GoalsPage } from './GoalsPage.tsx'
import { HabitDetailPage } from './HabitDetailPage.tsx'

const detail = (overrides: Partial<HabitDetailDto> = {}): HabitDetailDto => ({
  ...habitFixture(),
  logs: ['2026-11-03', '2026-11-04', '2026-11-09', '2026-11-10', '2026-11-12'],
  weeks: [
    { weekStart: '2026-11-09', eligibleDays: 5, loggedDays: 3, unloggedDays: 2, rate: 0.6 },
    { weekStart: '2026-11-02', eligibleDays: 7, loggedDays: 2, unloggedDays: 5, rate: 2 / 7 },
  ],
  ...overrides,
})

const pageProps = {
  today: '2026-11-13',
  isLoading: false,
  onRetry: () => {},
  onEdit: () => {},
  onDelete: () => {},
}

describe('HabitDetailPage', () => {
  it('build habit: streak tiles, history grid and weekly missed days', async () => {
    await renderWithRouter(<HabitDetailPage {...pageProps} habit={detail()} />)
    expect(screen.getByRole('heading', { name: 'Read 20 pages' })).toBeTruthy()
    expect(screen.getByText('Current streak')).toBeTruthy()
    expect(screen.getByText('Weekly completion')).toBeTruthy()
    // Current week: 2 unlogged days, but today is not missed yet -> 1.
    const rows = screen.getAllByRole('row').map((row) => row.textContent)
    expect(rows.some((text) => text?.startsWith('9 Nov(so far)31'))).toBe(true)
    expect(rows.some((text) => text?.startsWith('2 Nov25'))).toBe(true)
    // 2 weeks x 7 days.
    expect(document.querySelectorAll('td [data-status]')).toHaveLength(14)
  })

  it('break habit: clean days and relapse counts', async () => {
    await renderWithRouter(
      <HabitDetailPage
        {...pageProps}
        habit={detail({ type: 'break', streak: { current: 1, longest: 5 } })}
      />,
    )
    expect(screen.getByText('Clean now')).toBeTruthy()
    expect(screen.getByText('Weekly clean days')).toBeTruthy()
    expect(screen.getByText('in the last 2 weeks')).toBeTruthy()
    expect(document.querySelectorAll('[data-status="relapse"]').length).toBeGreaterThan(0)
  })

  it('shows skeletons while loading and a retry on error', async () => {
    const onRetry = vi.fn()
    const { unmount } = await renderWithRouter(
      <HabitDetailPage {...pageProps} habit={undefined} isLoading />,
    )
    expect(screen.queryByRole('heading')).toBeNull()
    unmount()

    await renderWithRouter(
      <HabitDetailPage
        {...pageProps}
        habit={undefined}
        error="This habit does not exist or was deleted."
        onRetry={onRetry}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalledOnce()
  })

  it('wires edit and delete', async () => {
    const onEdit = vi.fn()
    const onDelete = vi.fn()
    await renderWithRouter(
      <HabitDetailPage {...pageProps} habit={detail()} onEdit={onEdit} onDelete={onDelete} />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(onEdit).toHaveBeenCalledOnce()
    expect(onDelete).toHaveBeenCalledOnce()
  })
})

describe('GoalsPage', () => {
  const goal: GoalDto = {
    id: 1,
    title: 'One week',
    targetDays: 7,
    deadline: null,
    createdAt: 'x',
    habit: { id: 1, name: 'Read', type: 'build' },
    progress: { currentDays: 3, targetDays: 7, percent: 42, achieved: false },
  }

  it('lists goals and passes the clicked goal to the handlers', async () => {
    const onEditGoal = vi.fn()
    const onDeleteGoal = vi.fn()
    await renderWithRouter(
      <GoalsPage
        goals={[goal]}
        hasHabits
        isLoading={false}
        onRetry={() => {}}
        onNewGoal={() => {}}
        onEditGoal={onEditGoal}
        onDeleteGoal={onDeleteGoal}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(onEditGoal).toHaveBeenCalledWith(goal)
    expect(onDeleteGoal).toHaveBeenCalledWith(goal)
  })

  it('invites the first goal when there are habits but no goals', async () => {
    const onNewGoal = vi.fn()
    await renderWithRouter(
      <GoalsPage
        goals={[]}
        hasHabits
        isLoading={false}
        onRetry={() => {}}
        onNewGoal={onNewGoal}
        onEditGoal={() => {}}
        onDeleteGoal={() => {}}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: '+ Add a goal' }))
    expect(onNewGoal).toHaveBeenCalledOnce()
  })
})

describe('AppLayout', () => {
  it('frames pages with the navbar and the signed-in email', async () => {
    await renderWithRouter(
      <AppLayout email="me@example.com" onLogout={() => {}}>
        <p>page body</p>
      </AppLayout>,
    )
    expect(screen.getByText('me@example.com')).toBeTruthy()
    expect(screen.getByText('page body')).toBeTruthy()
  })
})
