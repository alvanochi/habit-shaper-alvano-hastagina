# Architecture

## 1. Goal

Habit Shaper helps a user **build** good habits (daily check-ins, streaks, weekly missed days) and **break**
bad ones (clean-day streaks that reset on relapse), with **goals** attached to either kind of habit.

Non-functional targets from the brief:

- Lightweight and simple to run: the whole stack starts with a single `docker compose up`.
- Clean, readable, well-structured code.
- Schema bootstraps itself on first boot.

## 2. System overview

```
 Browser
   |
   |  http://localhost:8080
   v
+------------------------------+
| web  (nginx:alpine)          |
|  - serves React SPA (static) |
|  - proxies /api/* --------+  |
+---------------------------|--+
                            |  http://api:3000  (internal network only)
                            v
+------------------------------+
| api  (node:24-alpine)        |
|  Hono + TypeScript           |
|  routes -> services -> repos |
|  runs migrations on boot     |
+---------------------------|--+
                            |  mysql://db:3306  (internal network only)
                            v
+------------------------------+
| db   (mysql:8.4)             |
|  named volume: db-data       |
+------------------------------+
```

- **Same origin**: nginx serves the SPA and proxies `/api`, so the browser only ever talks to one origin.
  Cookies work without CORS configuration and the API and DB are never exposed to the host.
- **Stateless API**: auth is a signed JWT in an httpOnly cookie, so API containers can be scaled
  horizontally behind the proxy without shared session storage.

## 3. Monorepo layout (npm workspaces)

```
habit-shaper-alvano-hastagina/
  compose.yml              one-command stack
  packages/shared/         zod schemas, DTO types and calendar-date helpers used by BOTH api and web
  apps/api/                Hono REST API, Drizzle ORM, SQL migrations
  apps/web/                React SPA (Vite), served by nginx
  docs/                    architecture, design, data model, API, agentic log
```

Why a shared package: request validation (API) and form validation (web) use the **same zod schemas**,
so the contract cannot drift between the two sides.

## 4. Backend (apps/api)

```
src/
  index.ts           boot: validate env -> run migrations -> start server
  app.ts             createApp(): builds the Hono app (no side effects, used by tests)
  config/env.ts      zod-validated environment
  db/                drizzle client, schema, migrator
  middleware/        auth guard, timezone resolver, error handler
  lib/               pure helpers: streak, weekly stats, password, jwt, http errors
  modules/<feature>/ <feature>.routes.ts -> <feature>.service.ts -> <feature>.repository.ts
```

Layering rules:

| Layer      | Knows about                          | Responsibility                                |
| ---------- | ------------------------------------ | --------------------------------------------- |
| routes     | Hono context, zod validator, service | HTTP: parse, validate, map to status codes    |
| service    | repositories, lib                    | Business rules (ownership, streaks, progress) |
| repository | Drizzle                              | SQL only, always scoped by `userId`           |
| lib        | nothing                              | Pure, unit-tested functions                   |

Cross-cutting concerns:

- **Validation** at the trust boundary with `@hono/zod-validator` + shared schemas.
- **Errors**: services throw `HttpError(status, code, message)`; one error handler renders
  `{ "error": { "code", "message", "details?" } }`. Unknown errors become a generic 500 (no stack leak).
- **Ownership**: every habit/goal query includes `user_id = :currentUser`. Accessing someone else's
  resource returns `404`, not `403`, to avoid leaking existence.
- **Time zones**: a "day" is the user's local calendar day. The web app sends `X-Timezone: <IANA zone>`;
  the API derives "today" with `Intl.DateTimeFormat`. Dates are stored as SQL `DATE` (no time part).

## 5. Frontend (apps/web)

- **React 19 + Vite + TypeScript**.
- **TanStack Router** (file-based, type-safe params and search) for pages and auth guards.
- **TanStack Query** for all server state (caching, optimistic toggles, invalidation).
- **TanStack Form** + shared zod schemas for forms.
- **Zustand** only for truly global _client_ state: toast queue and modal state. Server data never goes
  into Zustand.
- **Tailwind CSS v4**, no UI or icon library. Neo-brutalism tokens live in one `@theme` block.
- **Atomic design**:

```
components/
  atoms/       smallest building blocks (Button, Input, Badge, Card, Checkbox...)
  molecules/   small combinations (FormField, StreakCounter, WeekStrip, ProgressBar, Toast...)
  organisms/   feature sections (HabitCard, GoalForm, WeeklyStatsTable, Modal, Navbar...)
  templates/   page skeletons (AuthLayout, AppLayout)
  pages/       templates filled with data (DashboardPage, HabitDetailPage, GoalsPage...)
routes/        thin TanStack Router files that render a page
hooks/         TanStack Query hooks per resource
lib/           api client, query client, small utils
stores/        zustand stores
```

## 6. Technology decisions

| Concern          | Choice                                        | Why                                                                                                                                                                       |
| ---------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| API framework    | Hono 4 on `@hono/node-server`                 | Tiny, fast, first-class TypeScript, built-in JWT/cookie helpers, `app.request()` makes tests easy without a running server                                                |
| ORM              | Drizzle ORM + mysql2                          | Type-safe, SQL-like, no engine binary, generates plain SQL migration files that are committed and reviewed                                                                |
| Migrations       | drizzle-kit generate, `migrate()` on API boot | Satisfies "schema bootstrap on first boot" with zero manual steps; idempotent on restarts                                                                                 |
| Password hashing | `node:crypto` scrypt                          | Strong KDF from the standard library, no native addon to compile in Alpine                                                                                                |
| Auth transport   | JWT in httpOnly, SameSite=Lax cookie          | Not readable by JS (XSS-resistant), stateless, same-origin so no CORS                                                                                                     |
| Validation       | zod (shared package)                          | Single source of truth for API and forms                                                                                                                                  |
| Date handling    | `Intl` + small pure helpers                   | Requirements are calendar-day math only; a date library is not needed                                                                                                     |
| TypeScript       | 6.0.x                                         | TS 7 (native compiler) is out, but `typescript-eslint` supports `<6.1`; we pin 6.0 for a working lint toolchain                                                           |
| Tests            | Vitest (api + web), Testing Library (web)     | One runner for both apps, fast, ESM-native                                                                                                                                |
| API build        | None: Node 24 runs `.ts` natively             | Node 24 strips types at runtime, so the API and `packages/shared` ship as source (`erasableSyntaxOnly`, `.ts` import paths). No bundler, no `dist`, `tsc` only typechecks |
| Primary keys     | `BIGINT UNSIGNED AUTO_INCREMENT`              | Drizzle's `serial()` on MySQL adds a redundant UNIQUE index next to the PK, so ids are declared explicitly                                                                |
| Runtime          | Node 24 LTS, MySQL 8.4 LTS                    | Long-term support versions                                                                                                                                                |
| Serving web      | nginx:alpine                                  | Small image, SPA fallback, reverse proxy to API                                                                                                                           |

## 7. Scalability notes

- API is stateless, so it can be scaled with `docker compose up --scale api=N` behind nginx.
- Indexes: `habits(user_id)`, `goals(user_id)`, unique `habit_logs(habit_id, log_date)` covers both
  the per-day lookup and the range scan used by streak calculation.
- Streaks are computed from logs on read. For one user this is a few hundred rows at most. If it ever
  becomes hot, cache `current_streak` on the habit row and update it on log writes.

## 8. Out of scope (deliberate)

Email verification (brief says none), password reset, social login, notifications/reminders,
dark mode, i18n. Auth rate limiting is noted as a known shortcut in code.
