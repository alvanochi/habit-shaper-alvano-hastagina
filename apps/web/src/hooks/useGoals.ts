import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { CreateGoalInput, UpdateGoalInput } from '@habit-shaper/shared'
import { api } from '../lib/api-client.ts'
import { queryKeys } from '../lib/query-client.ts'

export const goalsQueryOptions = queryOptions({
  queryKey: queryKeys.goals,
  queryFn: api.goals.list,
})

export const useGoals = () => useQuery(goalsQueryOptions)

const useInvalidateGoals = () => {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: queryKeys.goals })
}

export const useCreateGoal = () => {
  const invalidate = useInvalidateGoals()
  return useMutation({
    mutationFn: (input: CreateGoalInput) => api.goals.create(input),
    onSuccess: invalidate,
  })
}

export const useUpdateGoal = () => {
  const invalidate = useInvalidateGoals()
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: UpdateGoalInput }) =>
      api.goals.update(id, input),
    onSuccess: invalidate,
  })
}

export const useDeleteGoal = () => {
  const invalidate = useInvalidateGoals()
  return useMutation({ mutationFn: (id: number) => api.goals.remove(id), onSuccess: invalidate })
}
