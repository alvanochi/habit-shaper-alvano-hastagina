import type { QueryClient } from '@tanstack/react-query'
import { Link, Outlet, createRootRouteWithContext } from '@tanstack/react-router'
import { LoadError } from '../components/molecules/LoadError.tsx'
import { errorMessage } from '../lib/api-client.ts'

export interface RouterContext {
  queryClient: QueryClient
}

export const Route = createRootRouteWithContext<RouterContext>()({
  component: Outlet,
  // E.g. the API is down while checking the session: explain and offer a retry, never a blank page.
  errorComponent: ({ error, reset }) => (
    <main className="mx-auto grid min-h-dvh max-w-xl content-center px-4">
      <LoadError message={errorMessage(error)} onRetry={reset} />
    </main>
  ),
  notFoundComponent: () => (
    <main className="mx-auto grid min-h-dvh max-w-xl place-content-center gap-4 px-4 text-center">
      <p className="text-sm font-bold tracking-widest text-muted uppercase">404</p>
      <h1 className="text-4xl font-extrabold uppercase">Page not found</h1>
      <Link to="/" className="font-bold underline decoration-3 underline-offset-4">
        Back to today
      </Link>
    </main>
  ),
})
