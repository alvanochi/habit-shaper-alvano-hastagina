import { QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { HabitSummaryDto } from '@habit-shaper/shared'
import { createQueryClient, queryKeys } from '../lib/query-client.ts'
import { useToastStore } from '../stores/toast.store.ts'
import { habitFixture } from '../test/render.tsx'
import { useLogin, useLogout, useMe } from './useAuth.ts'
import { useCreateGoal, useGoals } from './useGoals.ts'
import { useHabits, useToggleToday, useTogglingHabitIds } from './useHabits.ts'

type Responder = (url: string, init: RequestInit) => Response | Promise<Response>
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
const apiError = (
  status: number,
  code: string,
  message: string,
  details?: Record<string, string[]>,
) => json(status, { error: { code, message, ...(details ? { details } : {}) } })

const mockApi = (responder: Responder) => {
  const fetchMock = vi.fn(async (url: string, init: RequestInit) => responder(url, init))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

const setup = (onSessionExpired = vi.fn()) => {
  const client = createQueryClient({ onSessionExpired })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return { client, wrapper, onSessionExpired }
}

beforeEach(() => useToastStore.setState({ toasts: [] }))
afterEach(() => vi.unstubAllGlobals())

describe('useToggleToday', () => {
  it('updates the card instantly, then keeps the server answer', async () => {
    const habit = habitFixture({ id: 3, streak: { current: 4, longest: 9 } })
    let release: () => void = () => {}
    const serverAnswer = { ...habit, loggedToday: true, streak: { current: 5, longest: 9 } }
    mockApi(async (url) => {
      if (url === '/api/habits') return json(200, { habits: [habit] })
      await new Promise<void>((resolve) => (release = resolve))
      return json(200, { habit: serverAnswer })
    })
    const { client, wrapper } = setup()
    await client.prefetchQuery({ queryKey: queryKeys.habitList, queryFn: async () => [habit] })

    const { result } = renderHook(
      () => ({ toggle: useToggleToday(), pending: useTogglingHabitIds() }),
      { wrapper },
    )
    act(() => result.current.toggle.mutate({ habit, today: '2026-11-13' }))

    await waitFor(() =>
      expect(client.getQueryData<HabitSummaryDto[]>(queryKeys.habitList)?.[0]?.loggedToday).toBe(
        true,
      ),
    )
    expect(result.current.pending.has(3)).toBe(true)

    act(() => release())
    await waitFor(() => expect(result.current.toggle.isSuccess).toBe(true))
    expect(client.getQueryData<HabitSummaryDto[]>(queryKeys.habitList)?.[0]?.streak.current).toBe(5)
    expect(result.current.pending.size).toBe(0)
  })

  it('rolls back and shows a toast when the server refuses', async () => {
    const habit = habitFixture({ id: 3 })
    mockApi(() => apiError(500, 'INTERNAL_ERROR', 'Something went wrong. Please try again.'))
    const { client, wrapper } = setup()
    client.setQueryData(queryKeys.habitList, [habit])

    const { result } = renderHook(() => useToggleToday(), { wrapper })
    act(() => result.current.mutate({ habit, today: '2026-11-13' }))

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(client.getQueryData<HabitSummaryDto[]>(queryKeys.habitList)?.[0]).toEqual(habit)
    expect(useToastStore.getState().toasts[0]).toMatchObject({ tone: 'error' })
  })
})

describe('global error handling', () => {
  it('treats UNAUTHENTICATED during use as an expired session', async () => {
    mockApi(() => apiError(401, 'UNAUTHENTICATED', 'Please log in to continue.'))
    const { wrapper, onSessionExpired } = setup()
    renderHook(() => useHabits(), { wrapper })
    await waitFor(() => expect(onSessionExpired).toHaveBeenCalledOnce())
  })

  it('does not treat the logged-out "me" probe as an expiry', async () => {
    mockApi(() => apiError(401, 'UNAUTHENTICATED', 'Please log in to continue.'))
    const { wrapper, onSessionExpired } = setup()
    const { result } = renderHook(() => useMe(), { wrapper })
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(onSessionExpired).not.toHaveBeenCalled()
  })

  it('keeps a wrong password inside the login form (no expiry, no toast)', async () => {
    mockApi(() => apiError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.'))
    const { wrapper, onSessionExpired } = setup()
    const { result } = renderHook(() => useLogin(), { wrapper })
    await act(() => result.current.mutateAsync({ email: 'a@b.co', password: 'x' }).catch(() => {}))
    expect(onSessionExpired).not.toHaveBeenCalled()
    expect(useToastStore.getState().toasts).toEqual([])
  })

  it('leaves 422 field errors to the form instead of toasting them', async () => {
    mockApi(() =>
      apiError(422, 'VALIDATION_ERROR', 'Some fields are invalid.', {
        title: ['Give the goal a title.'],
      }),
    )
    const { wrapper } = setup()
    const { result } = renderHook(() => useCreateGoal(), { wrapper })
    await act(() =>
      result.current.mutateAsync({ habitId: 1, title: '', targetDays: 3 }).catch(() => {}),
    )
    expect(result.current.error).toMatchObject({ details: { title: ['Give the goal a title.'] } })
    expect(useToastStore.getState().toasts).toEqual([])
  })
})

describe('session hooks', () => {
  it('login stores the user and drops data cached for anyone else', async () => {
    const user = { id: 2, email: 'b@b.co', createdAt: 'x' }
    mockApi(() => json(200, { user }))
    const { client, wrapper } = setup()
    client.setQueryData(queryKeys.goals, [{ id: 99 }])

    const { result } = renderHook(() => useLogin(), { wrapper })
    await act(() => result.current.mutateAsync({ email: 'b@b.co', password: 'correct-horse' }))
    expect(client.getQueryData(queryKeys.me)).toEqual(user)
    expect(client.getQueryData(queryKeys.goals)).toBeUndefined()
  })

  it('logout clears every cached query', async () => {
    mockApi(() => new Response(null, { status: 204 }))
    const { client, wrapper } = setup()
    client.setQueryData(queryKeys.me, { id: 1 })
    client.setQueryData(queryKeys.habitList, [habitFixture()])

    const { result } = renderHook(() => useLogout(), { wrapper })
    await act(() => result.current.mutateAsync())
    expect(client.getQueryCache().getAll()).toHaveLength(0)
  })

  it('goals load through the shared client', async () => {
    mockApi(() => json(200, { goals: [] }))
    const { wrapper } = setup()
    const { result } = renderHook(() => useGoals(), { wrapper })
    await waitFor(() => expect(result.current.data).toEqual([]))
  })
})
