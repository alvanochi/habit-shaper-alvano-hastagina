# Agentic Development Log

This project was built with **Claude Code** (Opus) acting as a pair programmer, with the developer
driving decisions and reviewing every step. The developer committed steps 0 to 4 by hand; from
step 5 the agent ran the git flow itself under the developer's account (see
[git-history.md](git-history.md)).

## Workflow

1. **Skills loaded first.** Before planning, the agent read the team's skill set
   (`everything-claude-code-main/skills`) and applied them throughout:
   | Skill               | How it was applied                                                                         |
   | ------------------- | ------------------------------------------------------------------------------------------ |
   | `gitflow`           | One `feat/modul-*` branch per step, conventional commits in English, SemVer tags per merge |
   | `ponytail`          | Smallest complete change, no speculative abstractions, stdlib before new deps              |
   | `coding-standards`  | Naming, immutability, no `any`, explicit error handling                                    |
   | `backend-patterns`  | routes -> services -> repositories, middleware, consistent error shape                     |
   | `frontend-patterns` | Composition, custom hooks for server state, atomic components                              |
   | `tdd-workflow`      | Failing specs first for streak / stats logic, coverage on domain code                      |
   | `security-review`   | zod at the boundary, scrypt hashing, httpOnly cookie, ownership checks, no secrets         |
   | `verification-loop` | Typecheck + lint + tests reported at the end of each step                                  |
2. **Plan mode.** The agent read the brief (PDF), asked clarifying questions, and wrote
   [plan.md](plan.md) before touching code.
3. **Stepper execution.** Each step is implemented on its own `feat/modul-*` branch, verified, and
   merged before the next one starts. Steps 0 to 4 were handed to the developer as a branch name,
   the exact `git add` paths per commit and the commit messages; from step 5 the agent committed,
   opened the pull request, merged it and tagged the release itself.
4. **Verification before every hand-off.** Typecheck, lint and tests on every step; from step 5 on,
   each step was also exercised against a real MySQL (curl, then a browser) before it was merged.
   Bugs found this way are recorded in the step log below, including the ones in the agent's own
   test harness.

## Clarifying questions asked in plan mode

| Question             | Answer                                                         |
| -------------------- | -------------------------------------------------------------- |
| Repository slug      | `habit-shaper-alvano-hastagina`                                |
| Backend framework    | Hono (runs on Node.js with TypeScript via `@hono/node-server`) |
| MySQL access layer   | Drizzle ORM                                                    |
| UI and docs language | English                                                        |

## Step log

### Step 0 - bootstrap (`main`)

Repository skeleton: `.gitignore` (excludes `node_modules`, build output, `.env`, keys),
`.editorconfig`, `.gitattributes` (LF everywhere so Windows checkouts build identical Linux images).

### Step 1 - architecture (`feat/modul-architecture`)

- Wrote [architecture.md](architecture.md): system diagram, layering rules, technology decisions.
- npm workspaces: `packages/shared`, `apps/api`, `apps/web`.
- Shared tooling: `tsconfig.base.json` (strict), flat ESLint config, Prettier.
- Decisions made by the agent and accepted:
  - **TypeScript pinned to 6.0.x.** `npm view typescript` showed 7.0 (native compiler) as latest, but
    `typescript-eslint` peer range is `<6.1.0`. Pinning keeps lint working.
  - **`minimatch` override.** `npm audit` flagged a moderate ReDoS in the ESLint dependency tree; an
    `overrides` entry to the patched major brings audit to 0 vulnerabilities.

### Step 2 - lo-fi design (`feat/modul-design-lofi`)

- [design/wireframes.md](design/wireframes.md): sitemap, five user flows (sign up, daily check-in,
  relapse, review, goals) and ASCII wireframes for every screen, modal and empty state.
- [design/design-system.md](design/design-system.md): neo-brutalism tokens (colour, type, border,
  shadow, motion), interaction states and the atomic component inventory.
- The agent verified colour contrast with a small script (WCAG formula) instead of guessing, and
  corrected its own first claim ("all ≥ 7:1") after danger red measured 6.1:1.
- UX decisions: habit type is immutable after creation (it changes what a log means); relapse gets
  a confirm dialog plus Undo in the toast; daily toggles are optimistic.
- **Design iteration 2 (developer feedback: "make it unique with primary and secondary colour, add
  animation, keep it lightweight").** The agent replaced the first palette with "Tangerine & Grape":
  primary `#FF7A3D` for building, secondary `#B69CFF` for breaking, aqua accent for goals, plum-black
  ink, peach paper with a CSS dot grid. Added a motion catalogue (pop, burst, number tick, cell fill,
  shake, countdown, staggered rise, progress grow, toast/modal entrances, marquee, sticker wiggle),
  all CSS keyframes on `transform`/`opacity`, disabled under `prefers-reduced-motion`. Contrast for
  every new colour was measured again before committing.
- A throwaway interactive HTML preview was rendered from the same tokens so the developer could
  review the look before any React code existed (kept outside the repo).

### Step 3 - data model (`feat/modul-data-model`)

- [data-model.md](data-model.md): Mermaid ERD, why one `habit_logs` table serves both habit types,
  date/time-zone policy, and the streak / weekly-stat rules written as example tables. Those tables
  become the unit test cases in step 4.
- `packages/shared`: zod schemas (auth, habit, goal) and DTO types, used by API validation and web
  forms alike. Smoke-tested by running the `.ts` source directly with Node.
- `apps/api/src/db/schema.ts` + generated `drizzle/0000_init.sql`.
- Agent decisions:
  - **No build step for the API.** Node 24 executes TypeScript natively (type stripping), so the API
    and the shared package run from source. Requires erasable-only syntax and `.ts` import paths,
    both enforced in `tsconfig`.
  - **Explicit `BIGINT UNSIGNED AUTO_INCREMENT` ids.** Reading the first generated SQL showed that
    Drizzle's `serial()` adds a redundant UNIQUE index per table on MySQL; the schema was changed and
    the migration regenerated.
  - Accepted risk: `npm audit` reports 4 moderate advisories in the old `esbuild` that `drizzle-kit`
    pulls in (dev-server CORS issue). It is a dev-only CLI used for `generate`; no esbuild dev
    server ever runs.
  - Docker was not running on the dev machine at this step, so applying the migration to a real
    MySQL is verified in step 5 when the API boots against the database.

### Step 4 - utils (`feat/modul-utils`)

- TDD: specs were written from the example tables in `data-model.md` first, then run and seen
  failing, then implemented: calendar helpers, build streak, clean streak, weekly stats (API) and
  `cn` + date formatting (web). 41 tests pass.
- **Refactor during the step:** the web app needs the same `addDays` / `startOfIsoWeek` /
  `todayIn` as the API, so `dates.ts` and its spec moved to `packages/shared` instead of being
  duplicated.
- **Debugging the test runner (honest record).** The first "red" run failed with
  `Cannot read properties of undefined (reading 'config')`, not with a missing-module error, so it
  did not actually prove anything. The agent stopped and investigated instead of moving on:
  1. Only one copy of Vitest was installed, so it was not a duplicate dependency.
  2. Vitest 4 failed the same way from the agent's shell, whose cwd used a lower-case drive letter
     (`c:\...`). Running from `C:\...` passed: a known Windows issue where the drive-letter case
     makes Vitest load itself twice.
  3. Vitest 5.1.0 (released 11 days earlier) still failed even from `C:\`, so the project pins
     **Vitest 4.1.x**.
  4. The red phase was then redone properly (implementation files moved away, specs fail to load
     the modules; restored, all green).
  - Not affected: Docker/Linux and terminals opened at `C:\`. Documented in the README
    troubleshooting section.
- A corrupted `node_modules` tree after the install/uninstall cycles (`npm` internal
  `reading 'location'` error) was fixed by reinstalling from the lockfile.

### Step 5 - API foundation (`feat/modul-api-foundation`)

From this step on the developer asked the agent to run the git flow itself (commit, push, PR, merge
commit, annotated tag) with the developer's own git identity and GitHub credentials, keeping the
same history shape as the PRs merged by hand.

- `createApp({ db, env, now })` builds the Hono app without side effects; `index.ts` does the
  boot sequence: validate env, wait for MySQL (retry), run migrations, serve, graceful shutdown.
- Cross-cutting pieces: zod-validated env that lists every problem at once, `HttpError` + one error
  handler (`{ error: { code, message, details } }`, unknown errors masked as 500), `validate()`
  wrapper giving per-field 422 details, `X-Timezone` middleware that sets `today` per request,
  secure headers, JSON 404.
- `GET /api/health` pings the database and answers 503 when it is down.
- Verified against a real MySQL 8.4 container (Docker): first boot applied `0000_init.sql`,
  a restart did not re-apply it, the unique `(habit_id, log_date)` key rejected a duplicate,
  deleting a user cascaded to habits and logs, and `DATE` values came back as plain strings
  (`dateStrings: true`). This closes the migration check deferred in step 3.
- 13 new tests (env parsing, health up/down, error mapping, secret masking, 422 details,
  malformed JSON, time zone resolution). 37 API tests in total.

### Step 6 - auth (`feat/modul-auth`)

- Register, login, logout, `me`. Passwords hashed with `node:crypto` scrypt (OWASP minimum
  parameters, self-describing `scrypt$N$r$p$salt$hash` format, NFKC-normalised input,
  constant-time compare). Sessions are HS256 JWTs (7 days) in an `httpOnly`, `SameSite=Lax`
  cookie; `verify` pins the algorithm so `alg` switching is rejected.
- Security choices from the `security-review` skill: one generic message for unknown email and
  wrong password, plus a dummy hash check so both paths take the same time (no account
  enumeration); duplicate e-mail handled both by a pre-check and by the unique key (race-safe);
  a session for a deleted account counts as logged out. Login rate limiting is a documented
  `shortcut:` comment.
- Repositories are injectable through `createApp({ repositories })`, so the HTTP tests run on an
  in-memory repository with the same contract (including the unique-email error) and need no
  database. 22 new tests, 59 API tests in total.
- Verified end to end against MySQL 8.4 with curl: register, me, duplicate 409, wrong password
  401, logout 204, me 401, login with different casing 200, cookie flags. The agent also checked
  the _real_ duplicate-key error shape: Drizzle wraps it as `DrizzleQueryError` with the MySQL
  code on `cause`, which the in-memory fake did not model. `isDuplicateKeyError` handles both, and
  a test now pins that behaviour.

### Step 7 - habits (`feat/modul-habits`)

- CRUD for habits plus `PUT/DELETE /habits/:id/logs/:date` (mark done for build habits, record
  relapse for break habits). Every response that changes a habit returns its fresh summary
  (streak, `loggedToday`, current week), so the UI can update without a second request.
- Repository -> service -> routes, as in the `backend-patterns` skill. Every query is scoped by
  `userId`; another user's habit is a 404 for read, update, log, unlog and delete alike.
- Extra domain rules found while writing the service, added to `data-model.md`: a start date
  cannot be in the future, and it cannot be moved after the first logged day (that would orphan
  logs). `type` is not in the update schema, so it cannot change.
- 14 new HTTP tests on an in-memory repository with the same contract (73 API tests total).
- Verified against MySQL 8.4 with curl and `X-Timezone: Asia/Jakarta`, where "today" was already
  Saturday 14 Nov while UTC was still Friday: idempotent `ON DUPLICATE KEY UPDATE` log, relapse
  reset to 0 with longest 5, history clipped to the start week, cascade delete of logs, second
  delete 404.

### Step 8 - goals (`feat/modul-goals`)

- Goal CRUD linked to one of the user's habits. Progress is computed on read from the habit's
  current streak (`floor` so 2/3 never shows as 67% "almost done", capped at 100%), so it can never
  drift out of sync with the logs.
- A goal can only point at the caller's own habit (422 otherwise); relinking re-checks it.
  Deleting a habit removes its goals through the FK cascade, mirrored in the in-memory fake.
- [api.md](api.md) documents every endpoint, the error codes and the DTO shapes. The backend is
  feature-complete for the brief at this point.
- A test failed on the first run because a test helper read the response body twice
  (`Body has already been read`); the helper now returns the parsed body. 13 new tests,
  86 API tests in total.
- Verified against MySQL 8.4 with curl: progress for build and break goals, cross-user link
  rejected, relink recalculates progress, cross-user delete 404, habit delete cascades to goals.

### Step 9 - web foundation (`feat/modul-web-foundation`)

- Before installing, the agent checked every package's peer ranges against Vite 8 and React 19
  (lesson from the Vitest 5 issue in step 4); all were compatible.
- Vite 8 + React 19 + TypeScript, TanStack Router with file-based routes (`routeTree.gen.ts` is
  generated and committed so `tsc` works before a build), TanStack Query with central query keys
  and "do not retry 4xx" defaults.
- Tailwind v4 `@theme` holds the whole "Tangerine & Grape" token set from the design system:
  colours, fonts, brutal and double-offset shadows, and the motion catalogue as `animate-*`
  utilities, plus `press`, `lift` and `stagger` utilities and a global reduced-motion switch.
- `api-client.ts` is the only place that talks to the server: same-origin fetch (cookie sent
  automatically), `X-Timezone` on every call, `ApiError` with per-field details, typed endpoint
  functions matching `docs/api.md`.
- Zustand is used only for client state that is truly global: the toast queue and the modal /
  confirm dialog (`await confirm({...})`). Server data lives in TanStack Query only.
- ESLint gains `react-hooks` rules for the web app.
- A test failed once because the fetch mock reused one `Response` whose body can only be read
  once; the mock now builds a fresh response per call. 23 web tests.
- Verified live: MySQL + API + Vite dev server; `/api` proxied with the session cookie, SPA served,
  design tokens compiled into utilities.

### Step 10 - UI kit (`feat/modul-ui-kit`)

- Atomic design, all styled with the design-system tokens and no UI or icon library:
  - atoms: `Button` (6 variants, loading state), `Input` / `Textarea` / `Select`, `Label`,
    `Sticker` (tilted text badge that wiggles), `Card` (tones, `lift` on hover), `Skeleton`;
  - molecules: `FormField` (render prop wiring id / `aria-invalid` / `aria-describedby`),
    `StreakCounter` (rolling number, state adjusted during render instead of an effect),
    `WeekStrip` (+ pure `dayStatus`), `ProgressBar`, `SegmentedControl` (springy thumb), `Toast`,
    `EmptyState`, `Marquee`;
  - organisms: `Modal` (portal, Escape / backdrop close, focus in and back, scroll lock),
    `ConfirmDialog` and `ToastViewport` bound to the Zustand stores, `Navbar`, `HabitCard`
    (build and break variants, burst on completion, "today is not missed yet"), `GoalCard`;
  - templates: `AuthLayout`, `AppLayout`. `burst()` is a 30-line DOM helper, not a dependency.
- Route skeletons for `/goals` and `/habits/$habitId` were added so typed `<Link>`s compile.
- Test stack: jsdom 30 (31.0.1 was one day old, so the previous minor was chosen) and Testing
  Library. 23 new component tests, 46 web tests in total.
- Debugging notes:
  - A `StreakCounter` test failed because the outgoing number never cleared. Before touching the
    component the agent probed jsdom: it has no `AnimationEvent`, so React listens for
    `webkitAnimationEnd` there. The component was right; a test helper now fires both event names.
  - A first check of the CSS bundle reported several arbitrary Tailwind classes as missing; it was
    the grep escaping, confirmed by searching the raw strings. All classes compile.

### Step 11 - design to code (`feat/modul-design-to-code`)

- Pages are presentational (`components/pages/*`: data and callbacks in, JSX out); routes are the
  containers. For this step the routes feed the pages from a **temporary demo store**
  (`src/demo/`) so the whole UI could be reviewed in a browser without the API; the integration
  step swaps it for TanStack Query and deletes it, without touching the pages.
- New building blocks: `HabitForm`, `GoalForm`, `AuthForm` (TanStack Form), `StatTile`,
  `HabitHistoryGrid`, `WeeklyStatsTable` (the brief's "missed days per week"), `LoadError`.
  Routes were regrouped under a pathless `_app` layout that mounts the form modals once.
- **Form validation stays single-sourced.** TanStack Form requires a schema whose input type is
  exactly the form values, but the API schemas accept `unknown` (coercion) or optional fields.
  `lib/form-schemas.ts` adapts only the _input_ side (HTML strings) and delegates every rule and
  message to the shared schemas; a test pins that the messages are identical.
- **Bug found by a failing test:** the "Passwords do not match." message did not appear on the
  first submit. The agent probed TanStack Form and confirmed the error _was_ mapped to the field;
  the real cause was that a field's render prop does not re-render on form-level state
  (`submissionAttempts`). Forms now subscribe with `useStore`, which also fixes the same latent
  bug for every field whose error already existed from typing.
- **Visual verification with screenshots** (headless Edge driven over the DevTools protocol by a
  small Node script using the built-in WebSocket):
  - Edge headless clamps the viewport to 504px, which made the first "mobile" capture look
    clipped; the agent measured `innerWidth`, then switched to device emulation for a true 375px
    viewport. Every page measures `scrollWidth == 375` (no horizontal scroll).
  - Fixed from what the screenshots showed: an achieved goal's bar was green on a green card
    (and a stacked `bg-*` override lost to stylesheet order, so the fill colour is now chosen,
    never stacked); the weekly table's bar column is hidden on phones; week labels no longer
    wrap; the habit modal's accent shadow now follows the build / break switch as in the
    wireframe.
  - Screenshots are kept in [screenshots/](screenshots/).
- 15 new tests (form adapters, forms, pages). 154 tests across the monorepo.

### Step 12 - integration (`feat/modul-integration`)

- Routes now feed the same presentational pages from TanStack Query hooks (`hooks/useAuth`,
  `useHabits`, `useGoals`); the temporary demo store from step 11 is deleted. Pages were not
  touched, which validated the step-11 split.
- Auth guard: the pathless `_app` route's `beforeLoad` ensures the `me` query and redirects to
  `/login?redirect=<path>` on 401; login / register skip the form when a session exists and
  return to the requested page through `safeRedirect` (rejects `https://…`, `//…`, `/\…`, so the
  login page cannot be used as an open redirect).
- Optimistic daily toggle: the card flips instantly (`toggleTodayOptimistically`, unit-tested),
  the server summary replaces the guess, a failure rolls back with a toast; buttons of habits with
  a request in flight are disabled. Relapse: confirm dialog, then a toast with Undo.
- Errors: one global handler. Mutation errors become toasts except 422 / field errors, which go
  back into the form; any `UNAUTHENTICATED` response after login clears the cache and returns to
  the login page.
  - Caught while designing it: a wrong password is also a 401 (`INVALID_CREDENTIALS`). Treating
    every 401 as "session expired" would have bounced a failed login back to the login page, so
    only the `UNAUTHENTICATED` code counts.
  - Query keys are compared by value, not by array reference.
- **Browser E2E (11 steps, passing)**: headless Edge driven over the DevTools protocol against the
  real API and MySQL: logged-out redirect, register with a mismatched-password error, create a
  build habit, optimistic "Mark done" confirmed by the API, a break habit started 5 days ago shows
  DAY 6, relapse with confirm and Undo, detail table, goal with 1 / 30 progress, logout + guarded
  route, generic wrong-password message, and the redirect back to the requested page.
  - Every failure on the way was in the harness, and each was diagnosed before changing anything:
    a disk-cache read failure in fresh headless profiles (cache disabled), stale Edge processes
    keeping an old session cookie (PowerShell 5.1 has no `CommandLine` on `Get-Process`; killed
    via `Win32_Process` and cookies cleared per run), and text matching that ignored CSS
    `text-transform` and the line breaks `innerText` adds around grid items.
- 12 new tests (optimistic toggle, safe redirect). 166 tests across the monorepo.

### Step 13 - testing (`feat/modul-testing`)

The test pyramid now has four layers, each covering what the one below cannot:

| Layer            | Where                                                         | Runs against                              | Count       |
| ---------------- | ------------------------------------------------------------- | ----------------------------------------- | ----------- |
| Unit             | `packages/shared`, `apps/api/src/lib`, `apps/web/src/lib`     | pure functions                            | part of 191 |
| HTTP / component | `apps/api/src/**/*.routes.test.ts`, `apps/web/src/components` | in-memory repositories, jsdom             | part of 191 |
| Integration      | `apps/api/test/` (`npm run test:integration`)                 | the real API + MySQL 8.4                  | 9           |
| Browser E2E      | `e2e/browser-flow.mjs` (`npm run test:e2e`)                   | a running stack in headless Chrome / Edge | 11 steps    |

- **Integration tests** cover what fakes cannot prove: three simultaneous sign-ups with one
  email (exactly one 201), five concurrent logs of the same day (one row), cascades, DATE values,
  the goal join, cross-user isolation on every route, and "today" for users at UTC+14 and UTC-11.
  The suite refuses to run unless the database name ends in `_test` (verified), because it
  truncates every table.
- **Coverage**, measured first and then enforced with a floor just below the measured numbers:
  shared 100% lines, API 99% lines / 88% branches, web 90% lines / 88% branches. Raising the
  web number meant testing what actually carried risk, not chasing lines: the optimistic toggle
  and its rollback, the global error rules (expired session vs wrong password, 422 kept in forms),
  cache clearing on login/logout, and the detail page. Excluded from unit coverage, on purpose
  and documented in the configs: SQL repositories and boot code (integration suite) and route
  containers (E2E).
- **Browser E2E moved into the repo**: it now launches the browser itself with a throwaway
  profile (port 0 + `DevToolsActivePort`), so it is one command on Windows, macOS or Linux. A
  first run passed all 11 steps but then crashed with `EPERM` deleting the profile, because the
  browser had not exited yet on Windows; it now closes the browser via `Browser.close`, waits for
  the process, and cleans up best-effort so cleanup can never fail a passing run.

### Step 14 - containerization (`feat/modul-containerization`)

- `compose.yml` at the root starts MySQL 8.4, the API and the web app with one command; every
  variable has a default, so no `.env` is required (`.env.example` documents the overrides).
  Start order is enforced by health checks: db healthy -> API healthy (it waits for MySQL and
  applies migrations) -> web. Only port 8080 is published; the API and database stay on the
  internal network.
- The MySQL health check pings over TCP on purpose: during first-boot initialisation MySQL runs
  a temporary socket-only server, so a socket ping reports "healthy" too early.
- API image: multi-stage, production dependencies only, non-root, runs the TypeScript sources
  directly with Node 24 (no build step). Web image: Vite build served by `nginx:1.30-alpine`,
  which also proxies `/api` (same origin, so the httpOnly cookie needs no CORS), serves the SPA
  for deep links, caches hashed assets for a year and sets security headers including a CSP.
- `docker compose --profile test run --rm api-test` runs the integration suite against a
  throwaway MySQL on tmpfs.
- Verified from a clean state (volumes removed): stack ready in 24 s, migrations applied on first
  boot, browser E2E 11/11 against http://localhost:8080 (which also proves the CSP does not break
  the app; no CSP violations in the console), integration tests 9/9 in Docker, data persisted
  across `docker compose restart`, then a fresh clone of the branch built and ran on its own.
- Issues found while doing it: the first web image build failed because the workspace
  `tsconfig.json` extends the root `tsconfig.base.json`, which was not copied into the build
  context; and the asset location sent `Cache-Control` twice (`expires` plus `add_header`).

### Step 15 - docs and release (`feat/modul-docs-release`)

- [README](../README.md) rewritten for a reviewer on a clean machine: one command to run, the
  URL, what first boot does, every environment variable with its default, the three test layers
  with their commands, local development, project structure, screenshots and troubleshooting.
  Each command and log line quoted in it was checked against the code.
- Found while writing it: the API's dev mode reads `DB_*` variables from the root `.env`, but
  `.env.example` only listed the `MYSQL_*` names compose uses. A commented `DB_*` block now
  documents the local-development case.
- [git-history.md](git-history.md) records the branch, pull request and tag conventions, who ran
  git at which step, and where the commits differ from the plan written before any code.
- Final verification pass and version bump to 1.0.0, then release `v1.0.0`.

## Outcome

| Brief requirement                                 | Where                                                                      |
| ------------------------------------------------- | -------------------------------------------------------------------------- |
| Build habits: daily check, streak, weekly misses  | `apps/api/src/lib/streak.ts`, `weekly-stats.ts`; dashboard and detail page |
| Break habits: clean streak, reset on relapse      | same modules; relapse with confirm and Undo                                |
| Goal CRUD linked to a build or break habit        | `apps/api/src/modules/goals`, goals page                                   |
| Email and password authentication                 | `apps/api/src/modules/auth`, httpOnly session cookie                       |
| React, Node.js + TypeScript, MySQL                | `apps/web`, `apps/api`, MySQL 8.4                                          |
| One `docker compose up`, migrations on first boot | `compose.yml`, `apps/api/src/index.ts`                                     |
| `.env.example`, README with exact commands        | repository root                                                            |
| Tests                                             | 191 unit/component, 9 integration, 11-step browser E2E                     |

What the agent deliberately left out, following the `ponytail` skill and the brief: email
verification, password reset, login rate limiting (marked with a `shortcut:` comment), dark mode
and i18n.
