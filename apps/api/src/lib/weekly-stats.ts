import {
  addDays,
  eachDay,
  startOfIsoWeek,
  type IsoDate,
  type WeekStatDto,
} from '@habit-shaper/shared'

/** Stats for one ISO week, counting only days in [startDate, today]. */
export const weekStat = (
  weekStart: IsoDate,
  loggedDates: ReadonlySet<IsoDate>,
  startDate: IsoDate,
  today: IsoDate,
): WeekStatDto => {
  const eligible = eachDay(weekStart, addDays(weekStart, 6)).filter(
    (date) => date >= startDate && date <= today,
  )
  const eligibleDays = eligible.length
  const loggedDays = eligible.filter((date) => loggedDates.has(date)).length

  return {
    weekStart,
    eligibleDays,
    loggedDays,
    unloggedDays: eligibleDays - loggedDays,
    rate: eligibleDays === 0 ? 0 : loggedDays / eligibleDays,
  }
}

/**
 * Up to `weekCount` weeks ending with the current one, newest first.
 * Stops early at the week containing the start date; always includes the current week.
 */
export const weeklyStats = (
  loggedDates: IsoDate[],
  startDate: IsoDate,
  today: IsoDate,
  weekCount: number,
): WeekStatDto[] => {
  const logged = new Set(loggedDates)
  const currentWeek = startOfIsoWeek(today)
  const firstWeek = startOfIsoWeek(startDate)

  return Array.from({ length: weekCount }, (_, index) => addDays(currentWeek, -7 * index))
    .filter((weekStart, index) => index === 0 || weekStart >= firstWeek)
    .map((weekStart) => weekStat(weekStart, logged, startDate, today))
}
