import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { GoalDto } from '@habit-shaper/shared'
import { toast, useToastStore } from '../../stores/toast.store.ts'
import { useUiStore } from '../../stores/ui.store.ts'
import { habitFixture, renderWithRouter } from '../../test/render.tsx'
import { ConfirmDialog } from './ConfirmDialog.tsx'
import { GoalCard } from './GoalCard.tsx'
import { HabitCard } from './HabitCard.tsx'
import { Modal } from './Modal.tsx'
import { Navbar } from './Navbar.tsx'
import { ToastViewport } from './ToastViewport.tsx'

describe('Modal', () => {
  it('is a labelled dialog that closes on Escape and backdrop click', () => {
    const onClose = vi.fn()
    render(
      <Modal open onClose={onClose} title="New habit">
        <input aria-label="Name" />
      </Modal>,
    )
    const dialog = screen.getByRole('dialog', { name: 'New habit' })
    expect(document.activeElement).toBe(screen.getByLabelText('Name')) // focus moves inside

    fireEvent.keyDown(document, { key: 'Escape' })
    fireEvent.mouseDown(dialog.parentElement as Element)
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('renders nothing when closed', () => {
    render(
      <Modal open={false} onClose={() => {}} title="Hidden">
        content
      </Modal>,
    )
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('ConfirmDialog', () => {
  beforeEach(() => useUiStore.setState({ confirmRequest: null }))

  it('shows the pending question and resolves with the answer', async () => {
    render(<ConfirmDialog />)
    let answer: Promise<boolean> = Promise.resolve(false)
    act(() => {
      answer = useUiStore.getState().confirm({
        title: 'Reset your clean streak?',
        message: 'Your best is kept.',
        confirmLabel: 'Yes, reset',
      })
    })
    expect(screen.getByRole('dialog', { name: 'Reset your clean streak?' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Yes, reset' }))
    await expect(answer).resolves.toBe(true)
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('ToastViewport', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    useToastStore.setState({ toasts: [] })
  })
  afterEach(() => vi.useRealTimers())

  it('shows toasts, runs their action and hides them after a while', () => {
    const undo = vi.fn()
    render(<ToastViewport />)
    act(() => {
      toast.success('Streak reset.', { label: 'Undo', onClick: undo })
      toast.info('Saved.')
    })
    expect(screen.getByText('Streak reset.')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(undo).toHaveBeenCalledOnce()
    expect(screen.queryByText('Streak reset.')).toBeNull()

    act(() => vi.advanceTimersByTime(4600))
    expect(screen.queryByText('Saved.')).toBeNull()
  })
})

describe('HabitCard', () => {
  it('build habit: shows streak and missed days, and toggles today', async () => {
    const onToggle = vi.fn()
    await renderWithRouter(
      <HabitCard habit={habitFixture()} today="2026-11-13" onToggleToday={onToggle} />,
    )
    expect(screen.getByRole('link', { name: 'Read 20 pages' }).getAttribute('href')).toBe(
      '/habits/1',
    )
    expect(screen.getByTestId('streak-value').textContent).toBe('12')
    // 2 unlogged days include today, which is not missed yet.
    expect(screen.getByText('1 missed day this week')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Mark done' }))
    expect(onToggle).toHaveBeenCalledOnce()
  })

  it('build habit done today shows the done state', async () => {
    await renderWithRouter(
      <HabitCard
        habit={habitFixture({ loggedToday: true })}
        today="2026-11-13"
        onToggleToday={() => {}}
      />,
    )
    const button = screen.getByRole('button', { name: 'Done today' })
    expect(button.getAttribute('aria-pressed')).toBe('true')
  })

  it('break habit: shows clean days and the relapse action', async () => {
    const onToggle = vi.fn()
    await renderWithRouter(
      <HabitCard
        habit={habitFixture({
          name: 'Smoking',
          type: 'break',
          streak: { current: 6, longest: 14 },
          thisWeek: { ...habitFixture().thisWeek, loggedDays: 0, loggedDates: [] },
        })}
        today="2026-11-13"
        onToggleToday={onToggle}
      />,
    )
    expect(screen.getByText('CLEAN')).toBeTruthy()
    expect(screen.getByTestId('streak-value').textContent).toBe('6')
    expect(screen.getByText('best 14 days')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'I relapsed' }))
    expect(onToggle).toHaveBeenCalledOnce()
  })
})

describe('GoalCard', () => {
  const goal: GoalDto = {
    id: 3,
    title: '30-day reading streak',
    targetDays: 30,
    deadline: '2026-12-31',
    createdAt: '2026-11-01T00:00:00.000Z',
    habit: { id: 1, name: 'Read 20 pages', type: 'build' },
    progress: { currentDays: 12, targetDays: 30, percent: 40, achieved: false },
  }

  it('shows progress, link and deadline, and wires the actions', () => {
    const onEdit = vi.fn()
    const onDelete = vi.fn()
    render(<GoalCard goal={goal} onEdit={onEdit} onDelete={onDelete} />)
    expect(screen.getByText('Linked to Read 20 pages')).toBeTruthy()
    expect(screen.getByText('12 / 30 days done in a row')).toBeTruthy()
    expect(screen.getByText('Deadline 31 Dec 2026')).toBeTruthy()
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('40')

    fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(onEdit).toHaveBeenCalledOnce()
    expect(onDelete).toHaveBeenCalledOnce()
  })

  it('marks an achieved goal', () => {
    render(
      <GoalCard
        goal={{
          ...goal,
          deadline: null,
          progress: { currentDays: 31, targetDays: 30, percent: 100, achieved: true },
        }}
        onEdit={() => {}}
        onDelete={() => {}}
      />,
    )
    expect(screen.getByText('Achieved')).toBeTruthy()
    expect(screen.getByText('30 / 30 days done in a row')).toBeTruthy()
    expect(screen.getByText('No deadline')).toBeTruthy()
  })
})

describe('Navbar', () => {
  it('links to the main pages and logs out', async () => {
    const onLogout = vi.fn()
    await renderWithRouter(<Navbar email="alvano@example.com" onLogout={onLogout} />, '/goals')
    expect(screen.getByRole('link', { name: 'Goals' }).getAttribute('href')).toBe('/goals')
    expect(screen.getByRole('link', { name: 'Goals' }).className).toContain('bg-secondary')
    expect(screen.getByRole('link', { name: 'Today' }).className).not.toContain('bg-secondary!')
    fireEvent.click(screen.getByRole('button', { name: 'Log out' }))
    expect(onLogout).toHaveBeenCalledOnce()
  })
})
