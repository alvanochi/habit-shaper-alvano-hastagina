import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { toast } from '../stores/toast.store.ts'
import { ApiError } from './api-client.ts'

/** Central query keys so invalidation never depends on hand-typed arrays. */
export const queryKeys = {
  me: ['auth', 'me'] as const,
  /** Prefix of every habit query: invalidating it refreshes the list and all details. */
  habits: ['habits'] as const,
  habitList: ['habits', 'list'] as const,
  habit: (id: number) => ['habits', 'detail', id] as const,
  goals: ['goals'] as const,
}

/** Only an invalid or expired session; a wrong password (INVALID_CREDENTIALS) is a normal form error. */
const isSessionError = (error: unknown) =>
  error instanceof ApiError && error.code === 'UNAUTHENTICATED'

export const isMeQuery = (queryKey: readonly unknown[]) =>
  queryKey[0] === queryKeys.me[0] && queryKey[1] === queryKeys.me[1]

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: {
      /** The caller shows every error itself (e.g. the login form), so no global toast. */
      inlineErrors?: boolean
    }
  }
}

export interface QueryClientHooks {
  /** A session that expired mid-use (any 401 after login): clear data and go to the login page. */
  onSessionExpired?: () => void
}

export const createQueryClient = ({ onSessionExpired }: QueryClientHooks = {}) =>
  new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => {
        // The `me` probe answers 401 for every logged-out visit; that is not an expiry.
        if (isSessionError(error) && !isMeQuery(query.queryKey)) onSessionExpired?.()
      },
    }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _context, mutation) => {
        if (isSessionError(error)) return onSessionExpired?.()
        if (mutation.meta?.inlineErrors) return
        // 422 messages belong next to the fields; forms render them.
        if (error instanceof ApiError && error.status === 422) return
        toast.error(
          error instanceof Error ? error.message : 'Something went wrong. Please try again.',
        )
      },
    }),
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
