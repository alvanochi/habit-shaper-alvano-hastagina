import type { HabitSummaryDto, IsoDate } from '@habit-shaper/shared'

/**
 * Best guess of a habit after toggling today, shown instantly while the request is in flight.
 * The server's answer replaces it a moment later; on failure the previous value is restored.
 * build: done today on/off (streak +-1). break: relapse today on/off (clean streak 0 / restored).
 */
export const toggleTodayOptimistically = (
  habit: HabitSummaryDto,
  today: IsoDate,
  /** Clean streak to restore when undoing a relapse; the server returns the exact value. */
  previousCleanStreak?: number,
): HabitSummaryDto => {
  const loggedToday = !habit.loggedToday
  const delta = loggedToday ? 1 : -1
  const current =
    habit.type === 'build'
      ? Math.max(0, habit.streak.current + delta)
      : loggedToday
        ? 0
        : (previousCleanStreak ?? habit.streak.current)

  return {
    ...habit,
    loggedToday,
    streak: { current, longest: Math.max(habit.streak.longest, current) },
    thisWeek: {
      ...habit.thisWeek,
      loggedDays: habit.thisWeek.loggedDays + delta,
      unloggedDays: habit.thisWeek.unloggedDays - delta,
      loggedDates: loggedToday
        ? [...habit.thisWeek.loggedDates, today].sort()
        : habit.thisWeek.loggedDates.filter((date) => date !== today),
    },
  }
}

/**
 * Where to go after login: only same-site paths, so `?redirect=https://evil.example` or
 * `//evil.example` cannot turn the login form into an open redirect.
 */
export const safeRedirect = (target: string | undefined): string =>
  target && target.startsWith('/') && !target.startsWith('//') && !target.startsWith('/\\')
    ? target
    : '/'
