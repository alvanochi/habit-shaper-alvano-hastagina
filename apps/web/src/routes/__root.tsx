import type { QueryClient } from '@tanstack/react-query'
import { Link, Outlet, createRootRouteWithContext } from '@tanstack/react-router'

export interface RouterContext {
  queryClient: QueryClient
}

export const Route = createRootRouteWithContext<RouterContext>()({
  component: Outlet,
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
