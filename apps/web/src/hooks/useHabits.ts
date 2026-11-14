import {
  queryOptions,
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import type {
  CreateHabitInput,
  HabitSummaryDto,
  IsoDate,
  UpdateHabitInput,
} from '@habit-shaper/shared'
import { api } from '../lib/api-client.ts'
import { toggleTodayOptimistically } from '../lib/optimistic.ts'
import { queryKeys } from '../lib/query-client.ts'

export const habitsQueryOptions = queryOptions({
  queryKey: queryKeys.habitList,
  queryFn: api.habits.list,
})

export const habitQueryOptions = (id: number) =>
  queryOptions({
    queryKey: queryKeys.habit(id),
    queryFn: () => api.habits.get(id),
  })

export const useHabits = () => useQuery(habitsQueryOptions)
export const useHabit = (id: number) => useQuery(habitQueryOptions(id))

/** Puts a fresh summary from the server into the list cache, keeping everything else as is. */
const replaceInList = (habits: HabitSummaryDto[] | undefined, next: HabitSummaryDto) =>
  habits?.map((habit) => (habit.id === next.id ? next : habit))

const TOGGLE_KEY = ['habits', 'toggle-today'] as const

interface ToggleVariables {
  habit: HabitSummaryDto
  today: IsoDate
  /** Clean streak before a relapse, so an Undo can be shown instantly. */
  previousCleanStreak?: number
}

/**
 * Mark today done / undo (build) or record / undo a relapse (break), optimistically:
 * the card changes immediately, the server's summary replaces the guess, and a failure rolls back.
 */
export const useToggleToday = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: TOGGLE_KEY,
    mutationFn: ({ habit, today }: ToggleVariables) =>
      habit.loggedToday ? api.habits.unlog(habit.id, today) : api.habits.log(habit.id, today),

    onMutate: async ({ habit, today, previousCleanStreak }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.habitList })
      const previous = queryClient.getQueryData<HabitSummaryDto[]>(queryKeys.habitList)
      queryClient.setQueryData<HabitSummaryDto[]>(queryKeys.habitList, (habits) =>
        replaceInList(habits, toggleTodayOptimistically(habit, today, previousCleanStreak)),
      )
      return { previous }
    },
    onError: (_error, _variables, context) => {
      queryClient.setQueryData(queryKeys.habitList, context?.previous)
    },
    onSuccess: (fresh) => {
      queryClient.setQueryData<HabitSummaryDto[]>(queryKeys.habitList, (habits) =>
        replaceInList(habits, fresh),
      )
    },
    onSettled: (_data, _error, { habit }) => {
      // Detail history and goal progress depend on the same logs.
      void queryClient.invalidateQueries({ queryKey: queryKeys.habit(habit.id) })
      void queryClient.invalidateQueries({ queryKey: queryKeys.goals })
    },
  })
}

/** Ids of habits with a toggle in flight, so their buttons can be disabled against double taps. */
export const useTogglingHabitIds = (): ReadonlySet<number> =>
  new Set(
    useMutationState({
      filters: { mutationKey: TOGGLE_KEY, status: 'pending' },
      select: (mutation) => (mutation.state.variables as ToggleVariables).habit.id,
    }),
  )

const useInvalidateHabitsAndGoals = () => {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.habits }),
      queryClient.invalidateQueries({ queryKey: queryKeys.goals }),
    ])
}

export const useCreateHabit = () => {
  const invalidate = useInvalidateHabitsAndGoals()
  return useMutation({
    mutationFn: (input: CreateHabitInput) => api.habits.create(input),
    onSuccess: invalidate,
  })
}

export const useUpdateHabit = () => {
  const invalidate = useInvalidateHabitsAndGoals()
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: UpdateHabitInput }) =>
      api.habits.update(id, input),
    onSuccess: invalidate,
  })
}

export const useDeleteHabit = () => {
  const queryClient = useQueryClient()
  const invalidate = useInvalidateHabitsAndGoals()
  return useMutation({
    mutationFn: (id: number) => api.habits.remove(id),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: queryKeys.habit(id) })
      return invalidate()
    },
  })
}
