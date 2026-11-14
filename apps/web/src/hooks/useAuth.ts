import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { LoginInput, RegisterInput } from '@habit-shaper/shared'
import { api } from '../lib/api-client.ts'
import { isMeQuery, queryKeys } from '../lib/query-client.ts'

/** The signed-in user. A 401 here simply means "logged out", so it is never retried. */
export const meQueryOptions = queryOptions({
  queryKey: queryKeys.me,
  queryFn: api.auth.me,
  staleTime: 5 * 60_000,
  retry: false,
})

export const useMe = () => useQuery(meQueryOptions)

/** Login and register both start a session; the new user replaces whatever was cached. */
const useSessionMutation = <Input>(start: (input: Input) => ReturnType<typeof api.auth.me>) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: start,
    meta: { inlineErrors: true },
    onSuccess: (user) => {
      queryClient.removeQueries({ predicate: (query) => !isMeQuery(query.queryKey) })
      queryClient.setQueryData(queryKeys.me, user)
    },
  })
}

export const useLogin = () => useSessionMutation<LoginInput>(api.auth.login)
export const useRegister = () => useSessionMutation<RegisterInput>(api.auth.register)

export const useLogout = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.auth.logout,
    // Drop every cached habit and goal so the next account never sees the previous one's data.
    onSettled: () => queryClient.clear(),
  })
}
