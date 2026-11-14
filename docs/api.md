# REST API

Base URL: `/api` (behind nginx at `http://localhost:8080/api` in Docker). JSON in, JSON out.
Request schemas are the zod schemas in [`packages/shared/src/schemas`](../packages/shared/src/schemas);
response types are the `*Dto` interfaces next to them.

## Conventions

| Topic     | Rule                                                                                                   |
| --------- | ------------------------------------------------------------------------------------------------------ |
| Auth      | Session cookie `hs_session` (HS256 JWT, `HttpOnly`, `SameSite=Lax`, 7 days), set by register/login     |
| Time zone | Send `X-Timezone: <IANA zone>` (e.g. `Asia/Jakarta`). It defines "today". Missing or invalid means UTC |
| Dates     | Calendar dates as `YYYY-MM-DD` strings; timestamps (`createdAt`) as ISO 8601 UTC                       |
| Ownership | Habits and goals of other users do not exist for you: `404`                                            |
| Errors    | `{ "error": { "code": "...", "message": "...", "details"?: { "<field>": ["..."] } } }`                 |

Error codes:

| Status | Code                  | When                                                    |
| ------ | --------------------- | ------------------------------------------------------- |
| 400    | `BAD_REQUEST`         | Malformed JSON body                                     |
| 401    | `UNAUTHENTICATED`     | No session, invalid or expired session, deleted account |
| 401    | `INVALID_CREDENTIALS` | Wrong email or password (same message for both)         |
| 404    | `NOT_FOUND`           | Unknown route, or a habit/goal that is not yours        |
| 409    | `EMAIL_TAKEN`         | Registering an email that already has an account        |
| 422    | `VALIDATION_ERROR`    | Invalid input; `details` lists messages per field       |
| 500    | `INTERNAL_ERROR`      | Unexpected failure (details are logged, never returned) |

## Health

### `GET /health`

`200 { "status": "ok", "database": "up" }` or `503 { "status": "degraded", "database": "down" }`.

## Auth

### `POST /auth/register`

```json
{ "email": "alvano@example.com", "password": "at-least-8-chars" }
```

`201 { "user": UserDto }` and sets the session cookie. Email is trimmed and lowercased.
Errors: `409 EMAIL_TAKEN`, `422` (email format, password 8 to 128 characters).

### `POST /auth/login`

Same body. `200 { "user": UserDto }` and sets the session cookie. Errors: `401 INVALID_CREDENTIALS`.

### `POST /auth/logout`

`204`, clears the cookie. Works without a session.

### `GET /auth/me` (auth)

`200 { "user": UserDto }`.

```ts
interface UserDto {
  id: number
  email: string
  createdAt: string
}
```

## Habits (all require auth)

### `GET /habits`

`200 { "habits": HabitSummaryDto[] }`, oldest first.

### `POST /habits`

```json
{ "name": "Read 20 pages", "description": "optional", "type": "build", "startDate": "2026-11-01" }
```

`201 { "habit": HabitSummaryDto }`. `type` is `build` or `break` and can never change.
`startDate` cannot be in the future (for a break habit: the first clean day).

### `GET /habits/:id?weeks=8`

`200 { "habit": HabitDetailDto }`. `weeks` is 1 to 52 (default 8); history stops at the week that
contains the start date.

### `PATCH /habits/:id`

Any of `name`, `description` (`null` or `""` clears it), `startDate`. At least one field.
`startDate` cannot be in the future or after the first logged day. `200 { "habit": HabitSummaryDto }`.

### `DELETE /habits/:id`

`204`. Also deletes the habit's logs and every goal linked to it.

### `PUT /habits/:id/logs/:date`

Build habit: mark `date` as done. Break habit: record a relapse on `date`.
Idempotent. `date` must be between the start date and today. `200 { "habit": HabitSummaryDto }`.

### `DELETE /habits/:id/logs/:date`

Undo the above. `200 { "habit": HabitSummaryDto }`.

```ts
interface HabitSummaryDto {
  id: number
  name: string
  description: string | null
  type: 'build' | 'break'
  startDate: string
  createdAt: string
  streak: { current: number; longest: number } // build: done days, break: clean days
  loggedToday: boolean // build: done today, break: relapsed today
  thisWeek: WeekStatDto & { loggedDates: string[] }
}

interface WeekStatDto {
  weekStart: string // Monday
  eligibleDays: number // days in [startDate, today] within this week
  loggedDays: number // build: done, break: relapses
  unloggedDays: number // build: missed, break: clean
  rate: number // loggedDays / eligibleDays, 0..1
}

interface HabitDetailDto extends HabitSummaryDto {
  logs: string[] // logged dates inside the history window, ascending
  weeks: WeekStatDto[] // newest first
}
```

## Goals (all require auth)

### `GET /goals`

`200 { "goals": GoalDto[] }`.

### `POST /goals`

```json
{ "habitId": 1, "title": "30-day reading streak", "targetDays": 30, "deadline": "2026-12-31" }
```

`201 { "goal": GoalDto }`. `habitId` must be one of your habits (`422` otherwise), `targetDays`
1 to 3650, `deadline` optional and informational.

### `PATCH /goals/:id`

Any of the create fields; `"deadline": null` clears it; a new `habitId` relinks the goal.
`200 { "goal": GoalDto }`.

### `DELETE /goals/:id`

`204`.

```ts
interface GoalDto {
  id: number
  title: string
  targetDays: number
  deadline: string | null
  createdAt: string
  habit: { id: number; name: string; type: 'build' | 'break' }
  progress: {
    currentDays: number // the habit's current streak
    targetDays: number
    percent: number // floor(current / target * 100), capped at 100
    achieved: boolean // currentDays >= targetDays
  }
}
```

## Example session

```bash
B=http://localhost:8080/api
curl -c jar -X POST $B/auth/register -H 'Content-Type: application/json' \
  -d '{"email":"me@example.com","password":"correct-horse"}'
curl -b jar -X POST $B/habits -H 'Content-Type: application/json' -H 'X-Timezone: Asia/Jakarta' \
  -d '{"name":"Read","type":"build","startDate":"2026-11-01"}'
curl -b jar -X PUT $B/habits/1/logs/2026-11-14 -H 'X-Timezone: Asia/Jakarta'
curl -b jar -X POST $B/goals -H 'Content-Type: application/json' \
  -d '{"habitId":1,"title":"30-day streak","targetDays":30}'
```
