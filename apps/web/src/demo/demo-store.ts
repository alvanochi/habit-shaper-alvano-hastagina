/** TEMPORARY in-browser state for the design-to-code review. Deleted in the integration step. */
import { create } from 'zustand'
import type {
  CreateGoalInput,
  CreateHabitInput,
  GoalDto,
  HabitDetailDto,
} from '@habit-shaper/shared'
import { localToday } from '../lib/dates.ts'
import { createDemoGoals, createDemoHabits } from './demo-data.ts'

interface DemoState {
  habits: HabitDetailDto[]
  goals: GoalDto[]
  toggleToday: (id: number) => void
  saveHabit: (values: CreateHabitInput, id?: number) => void
  deleteHabit: (id: number) => void
  saveGoal: (values: CreateGoalInput, id?: number) => void
  deleteGoal: (id: number) => void
}

const initialHabits = createDemoHabits()

export const useDemoStore = create<DemoState>()((set, get) => ({
  habits: initialHabits,
  goals: createDemoGoals(initialHabits),

  toggleToday: (id) => {
    const today = localToday()
    const habits = get().habits.map((habit) => {
      if (habit.id !== id) return habit
      const loggedToday = !habit.loggedToday
      const delta = loggedToday ? 1 : -1
      const isBuild = habit.type === 'build'
      const current = isBuild
        ? habit.streak.current + delta
        : loggedToday
          ? 0
          : habit.streak.current
      return {
        ...habit,
        loggedToday,
        streak: { current, longest: Math.max(habit.streak.longest, current) },
        thisWeek: {
          ...habit.thisWeek,
          loggedDays: habit.thisWeek.loggedDays + delta,
          unloggedDays: habit.thisWeek.unloggedDays - delta,
          loggedDates: loggedToday
            ? [...habit.thisWeek.loggedDates, today]
            : habit.thisWeek.loggedDates.filter((date) => date !== today),
        },
      }
    })
    set({
      habits,
      goals: createDemoGoals(habits).filter((g) => get().goals.some((x) => x.id === g.id)),
    })
  },

  saveHabit: (values, id) => {
    const existing = get().habits
    if (id !== undefined) {
      set({
        habits: existing.map((h) =>
          h.id === id ? { ...h, ...values, description: values.description ?? null } : h,
        ),
      })
      return
    }
    const nextId = Math.max(0, ...existing.map((h) => h.id)) + 1
    const blank: HabitDetailDto = {
      id: nextId,
      name: values.name,
      description: values.description ?? null,
      type: values.type,
      startDate: values.startDate,
      createdAt: new Date().toISOString(),
      streak: {
        current: values.type === 'break' ? 1 : 0,
        longest: values.type === 'break' ? 1 : 0,
      },
      loggedToday: false,
      thisWeek: {
        weekStart: existing[0]?.thisWeek.weekStart ?? localToday(),
        eligibleDays: 1,
        loggedDays: 0,
        unloggedDays: 1,
        rate: 0,
        loggedDates: [],
      },
      logs: [],
      weeks: [],
    }
    set({ habits: [...existing, blank] })
  },

  deleteHabit: (id) =>
    set({
      habits: get().habits.filter((h) => h.id !== id),
      goals: get().goals.filter((g) => g.habit.id !== id),
    }),

  saveGoal: (values, id) => {
    const habit = get().habits.find((h) => h.id === values.habitId)
    if (!habit) return
    const current = habit.streak.current
    const goal: GoalDto = {
      id: id ?? Math.max(0, ...get().goals.map((g) => g.id)) + 1,
      title: values.title,
      targetDays: values.targetDays,
      deadline: values.deadline ?? null,
      createdAt: new Date().toISOString(),
      habit: { id: habit.id, name: habit.name, type: habit.type },
      progress: {
        currentDays: current,
        targetDays: values.targetDays,
        percent: Math.min(100, Math.floor((current / values.targetDays) * 100)),
        achieved: current >= values.targetDays,
      },
    }
    set({
      goals:
        id === undefined
          ? [...get().goals, goal]
          : get().goals.map((g) => (g.id === id ? goal : g)),
    })
  },

  deleteGoal: (id) => set({ goals: get().goals.filter((g) => g.id !== id) }),
}))
