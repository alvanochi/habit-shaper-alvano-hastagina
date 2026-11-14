import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider, createRouter } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createQueryClient } from './lib/query-client.ts'
import { routeTree } from './routeTree.gen.ts'
import { toast } from './stores/toast.store.ts'
import './styles/index.css'

const queryClient = createQueryClient({
  onSessionExpired: () => {
    // Several queries can fail together; react once.
    if (router.state.location.pathname === '/login') return
    queryClient.clear()
    toast.info('Your session ended. Please log in again.')
    void router.navigate({ to: '/login', search: { redirect: router.state.location.href } })
  },
})

const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPreload: 'intent',
  // Loaders read from the query cache, so the router itself never needs to cache.
  defaultPreloadStaleTime: 0,
  scrollRestoration: true,
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('Missing #root element')

createRoot(rootElement).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
)
