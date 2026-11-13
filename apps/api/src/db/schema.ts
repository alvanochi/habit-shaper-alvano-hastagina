import { relations } from 'drizzle-orm'
import {
  bigint,
  date,
  index,
  int,
  mysqlEnum,
  mysqlTable,
  timestamp,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/mysql-core'
import { HABIT_TYPES } from '@habit-shaper/shared'

const bigintId = (name: string) => bigint(name, { mode: 'number', unsigned: true })
// Not `serial()`: in MySQL that adds a redundant UNIQUE index next to the primary key.
const primaryId = () => bigintId('id').autoincrement().primaryKey()
const idRef = (name: string) => bigintId(name).notNull()

const timestamps = {
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow(),
}

export const users = mysqlTable('users', {
  id: primaryId(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 255 }).notNull(),
  ...timestamps,
})

export const habits = mysqlTable(
  'habits',
  {
    id: primaryId(),
    userId: idRef('user_id').references(() => users.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 100 }).notNull(),
    description: varchar('description', { length: 500 }),
    type: mysqlEnum('type', HABIT_TYPES).notNull(),
    // Dates are calendar days in the user's time zone, kept as 'YYYY-MM-DD' strings end to end.
    startDate: date('start_date', { mode: 'string' }).notNull(),
    ...timestamps,
  },
  (table) => [index('habits_user_id_idx').on(table.userId)],
)

/** build habit: one row per day done. break habit: one row per relapse day. */
export const habitLogs = mysqlTable(
  'habit_logs',
  {
    id: primaryId(),
    habitId: idRef('habit_id').references(() => habits.id, { onDelete: 'cascade' }),
    logDate: date('log_date', { mode: 'string' }).notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  // Also serves range scans by habit ordered by date, so no separate index is needed.
  (table) => [uniqueIndex('habit_logs_habit_date_uq').on(table.habitId, table.logDate)],
)

export const goals = mysqlTable(
  'goals',
  {
    id: primaryId(),
    userId: idRef('user_id').references(() => users.id, { onDelete: 'cascade' }),
    habitId: idRef('habit_id').references(() => habits.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 150 }).notNull(),
    targetDays: int('target_days', { unsigned: true }).notNull(),
    deadline: date('deadline', { mode: 'string' }),
    ...timestamps,
  },
  (table) => [index('goals_user_id_idx').on(table.userId)],
)

export const usersRelations = relations(users, ({ many }) => ({
  habits: many(habits),
  goals: many(goals),
}))

export const habitsRelations = relations(habits, ({ one, many }) => ({
  user: one(users, { fields: [habits.userId], references: [users.id] }),
  logs: many(habitLogs),
  goals: many(goals),
}))

export const habitLogsRelations = relations(habitLogs, ({ one }) => ({
  habit: one(habits, { fields: [habitLogs.habitId], references: [habits.id] }),
}))

export const goalsRelations = relations(goals, ({ one }) => ({
  user: one(users, { fields: [goals.userId], references: [users.id] }),
  habit: one(habits, { fields: [goals.habitId], references: [habits.id] }),
}))

export type UserRow = typeof users.$inferSelect
export type HabitRow = typeof habits.$inferSelect
export type HabitLogRow = typeof habitLogs.$inferSelect
export type GoalRow = typeof goals.$inferSelect
