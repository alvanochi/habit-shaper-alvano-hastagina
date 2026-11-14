import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router'
import { act, render } from '@testing-library/react'
import type { ReactNode } from 'react'
import type { HabitSummaryDto } from '@habit-shaper/shared'

/** Renders UI that uses <Link> inside a tiny in-memory router with the app's real paths. */
export const renderWithRouter = async (ui: ReactNode, path = '/') => {
  const rootRoute = createRootRoute()
  const page = () => <>{ui}</>
  const routeTree = rootRoute.addChildren(
    ['/', '/goals', '/habits/$habitId', '/login', '/register'].map((routePath) =>
      createRoute({ getParentRoute: () => rootRoute, path: routePath, component: page }),
    ),
  )
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [path] }),
  })
  const result = render(<RouterProvider router={router} />)
  await router.load()
  return { ...result, router }
}

export const habitFixture = (overrides: Partial<HabitSummaryDto> = {}): HabitSummaryDto => ({
  id: 1,
  name: 'Read 20 pages',
  description: null,
  type: 'build',
  startDate: '2026-11-01',
  createdAt: '2026-11-01T00:00:00.000Z',
  streak: { current: 12, longest: 20 },
  loggedToday: false,
  thisWeek: {
    weekStart: '2026-11-09',
    eligibleDays: 5,
    loggedDays: 3,
    unloggedDays: 2,
    rate: 0.6,
    loggedDates: ['2026-11-09', '2026-11-10', '2026-11-12'],
  },
  ...overrides,
})

/**
 * Ends a CSS animation in tests. jsdom has no AnimationEvent, so React listens for the
 * vendor-prefixed `webkitAnimationEnd` there; real browsers fire `animationend`. Send both.
 */
export const endAnimation = (element: Element) => {
  act(() => {
    element.dispatchEvent(new Event('animationend', { bubbles: true }))
    element.dispatchEvent(new Event('webkitAnimationEnd', { bubbles: true }))
  })
}
