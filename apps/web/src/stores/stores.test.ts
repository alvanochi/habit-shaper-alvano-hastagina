import { beforeEach, describe, expect, it, vi } from 'vitest'
import { toast, useToastStore } from './toast.store.ts'
import { useUiStore } from './ui.store.ts'

describe('toast store', () => {
  beforeEach(() => useToastStore.setState({ toasts: [] }))

  it('pushes toasts with unique ids and dismisses them', () => {
    const first = toast.success('Saved.')
    const second = toast.error('Nope.')
    expect(useToastStore.getState().toasts.map((t) => [t.message, t.tone])).toEqual([
      ['Saved.', 'success'],
      ['Nope.', 'error'],
    ])
    useToastStore.getState().dismiss(first)
    expect(useToastStore.getState().toasts.map((t) => t.id)).toEqual([second])
  })

  it('keeps only the three newest toasts', () => {
    ;['a', 'b', 'c', 'd'].forEach((message) => toast.info(message))
    expect(useToastStore.getState().toasts.map((t) => t.message)).toEqual(['b', 'c', 'd'])
  })

  it('carries an optional action such as Undo', () => {
    const onClick = vi.fn()
    toast.success('Streak reset.', { label: 'Undo', onClick })
    useToastStore.getState().toasts[0]?.action?.onClick()
    expect(onClick).toHaveBeenCalledOnce()
  })
})

describe('ui store', () => {
  beforeEach(() => useUiStore.setState({ modal: null, confirmRequest: null }))

  it('opens and closes form modals', () => {
    useUiStore.getState().openModal({ kind: 'habit-form', defaultType: 'break' })
    expect(useUiStore.getState().modal).toEqual({ kind: 'habit-form', defaultType: 'break' })
    useUiStore.getState().closeModal()
    expect(useUiStore.getState().modal).toBeNull()
  })

  it('resolves confirm() with the answer and clears the dialog', async () => {
    const answer = useUiStore
      .getState()
      .confirm({ title: 'Delete habit?', message: 'Gone for good.', confirmLabel: 'Delete' })
    expect(useUiStore.getState().confirmRequest?.title).toBe('Delete habit?')

    useUiStore.getState().answerConfirm(true)
    await expect(answer).resolves.toBe(true)
    expect(useUiStore.getState().confirmRequest).toBeNull()
  })

  it('cancels an unanswered question when a new one is asked', async () => {
    const first = useUiStore.getState().confirm({ title: 'A', message: '', confirmLabel: 'Yes' })
    const second = useUiStore.getState().confirm({ title: 'B', message: '', confirmLabel: 'Yes' })
    await expect(first).resolves.toBe(false)
    useUiStore.getState().answerConfirm(true)
    await expect(second).resolves.toBe(true)
  })
})
