import { QueryClient } from '@tanstack/react-query'
import { ApiError } from './api-client.ts'

/** Central query keys so invalidation never depends on hand-typed arrays. */
export const queryKeys = {
  me: ['auth', 'me'] as const,
  habits: ['habits'] as const,
  habit: (id: number) => ['habits', id] as const,
  goals: ['goals'] as const,
}

export const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: true,
        // Client errors (401, 404, 422) will not fix themselves; only retry network and server errors.
        retry: (failureCount, error) =>
          failureCount < 2 &&
          !(error instanceof ApiError && error.status >= 400 && error.status < 500),
      },
      mutations: { retry: false },
    },
  })
