# Data Model and Domain Rules

Source of truth:

- Tables: [`apps/api/src/db/schema.ts`](../apps/api/src/db/schema.ts) (Drizzle)
- Migration: [`apps/api/drizzle/0000_init.sql`](../apps/api/drizzle/0000_init.sql) (generated, committed)
- API contract: [`packages/shared/src/schemas`](../packages/shared/src/schemas) (zod schemas + DTO types)

## 1. ERD

```mermaid
erDiagram
  users ||--o{ habits : owns
  users ||--o{ goals : owns
  habits ||--o{ habit_logs : "has days"
  habits ||--o{ goals : "measured by"

  users {
    bigint id PK
    varchar email UK "lowercased"
    varchar password_hash "scrypt"
    timestamp created_at
    timestamp updated_at
  }
  habits {
    bigint id PK
    bigint user_id FK
    varchar name "1..100"
    varchar description "nullable, max 500"
    enum type "build | break (immutable)"
    date start_date
    timestamp created_at
    timestamp updated_at
  }
  habit_logs {
    bigint id PK
    bigint habit_id FK
    date log_date "UNIQUE with habit_id"
    timestamp created_at
  }
  goals {
    bigint id PK
    bigint user_id FK
    bigint habit_id FK
    varchar title "1..150"
    int target_days "1..3650"
    date deadline "nullable"
    timestamp created_at
    timestamp updated_at
  }
```

All foreign keys are `ON DELETE CASCADE`: deleting a user removes their habits and goals; deleting
a habit removes its logs and the goals linked to it (the UI warns about linked goals first).

## 2. Why one log table for both habit types

A log row is "something happened on this day":

| Habit type | A row on day D means | No row on day D means |
| ---------- | -------------------- | --------------------- |
| `build`    | done on D            | missed on D           |
| `break`    | relapsed on D        | clean on D            |

One table keeps the schema small and lets the same streak and weekly-stat functions work for both
types, only reading the result differently. This is also why `type` is immutable after creation.

The unique key `(habit_id, log_date)` makes "mark done" / "record relapse" idempotent (a
double-click cannot create two rows) and is the index used for every date-range query.

## 3. Dates and time zones

- Every habit day is a **calendar date** (`DATE`, `'YYYY-MM-DD'` string end to end, never a JS `Date`).
- "Today" is the user's local date. The web app sends `X-Timezone: <IANA zone>` (from
  `Intl.DateTimeFormat().resolvedOptions().timeZone`); the API computes today with `Intl`. Unknown
  or missing zones fall back to UTC.
- Weeks are ISO weeks: Monday to Sunday.

## 4. Domain rules

### 4.1 Start date and logging

- A habit's `start_date` cannot be in the future, and cannot be moved after its first logged day
  (that would leave logs outside the habit's life). Both return `422`.
- A log date must be `>= start_date` and `<= today`. Future and pre-start dates return `422`.
- Logging the same day twice is a no-op (`PUT` is idempotent); `DELETE` removes the day (undo).

### 4.2 Build streak

- **Current**: number of consecutive done days ending **today**. If today is not done yet, count
  ending **yesterday** instead, so the streak stays alive until the day is over.
- **Longest**: the longest run of consecutive done days ever.

| Done days (today = 13 Nov) | Current | Longest | Note                              |
| -------------------------- | ------- | ------- | --------------------------------- |
| 11, 12, 13                 | 3       | 3       |                                   |
| 11, 12                     | 2       | 2       | today pending, streak still alive |
| 10, 11                     | 0       | 2       | yesterday missed, streak broken   |
| 1..5, 12, 13               | 2       | 5       |                                   |

### 4.3 Break (clean) streak

- **Current**:
  - no relapse yet: `days(today - start_date) + 1` (the start date is clean day 1);
  - otherwise: `days(today - last_relapse)` (the relapse day is day 0, the next day is day 1).
- **Longest**: the longest clean run between start, relapses and today.

| Start  | Relapses | Today  | Current | Longest |
| ------ | -------- | ------ | ------- | ------- |
| 8 Nov  | none     | 13 Nov | 6       | 6       |
| 1 Nov  | 7 Nov    | 13 Nov | 6       | 6       |
| 1 Nov  | 13 Nov   | 13 Nov | 0       | 12      |
| 13 Nov | none     | 13 Nov | 1       | 1       |

### 4.4 Weekly completion

For each ISO week, clipped to `[start_date, today]`:

- `eligibleDays` = days in the week that are on/after start and not in the future
- `loggedDays` = log rows in those days
- `unloggedDays` = `eligibleDays - loggedDays` (build: **missed days**, break: clean days)
- `rate` = `loggedDays / eligibleDays` (0 when nothing is eligible)

The habit list returns the current week; the detail view returns the last 8 weeks, newest first.

### 4.5 Goals

- A goal belongs to the user and is linked to exactly one of the user's habits; its kind (build or
  break) is the habit's type.
- Progress: `currentDays` = the habit's current streak, `percent = min(100, floor(current / target * 100))`,
  `achieved = current >= target`.
- `deadline` is informational (shown on the card); missing it does not change the goal.

## 5. Ownership

Every habit, log and goal query is filtered by the authenticated `user_id` (directly, or through
the habit for logs). A goal can only be linked to a habit the same user owns. Another user's id
returns `404 Not Found`.
