# Habit Shaper

Build positive habits and break negative ones through daily tracking and streaks.

- **Build habits** (read, exercise): mark each day done, keep a streak, see the days you missed
  each week.
- **Break habits** (smoking, doom-scrolling): count clean days; recording a relapse resets the
  streak, with Undo in case you tapped by mistake.
- **Goals**: "30-day reading streak" or "60 days smoke-free", each linked to a habit, with progress
  computed from that habit's current streak.
- Email and password accounts; every habit and goal is private to its owner.

![Dashboard](docs/screenshots/dashboard.png)

## Run it

You need Docker with Compose v2. Nothing else: no Node, no MySQL, no `.env` file.

```bash
git clone https://github.com/alvanochi/habit-shaper-alvano-hastagina.git
cd habit-shaper-alvano-hastagina
docker compose up --build
```

Open **http://localhost:8080** and create an account.

The first boot takes about half a minute: MySQL initialises its data directory, then the API waits
for it, applies the SQL migrations in `apps/api/drizzle/` and starts, then the web server starts.
The order is enforced by health checks, so there is nothing to run by hand. Later boots reuse the
`db-data` volume and skip migrations that were already applied.

```bash
docker compose up -d --build     # same, in the background
docker compose logs -f api       # "Database ready, migrations applied." then "API listening ..."
docker compose down              # stop, keep the data
docker compose down -v           # stop and delete the database volume
```

If port 8080 is taken, start with `WEB_PORT=8090 docker compose up --build` (or set it in `.env`).

## Configuration

Every variable has a default in [compose.yml](compose.yml), so the app runs without a `.env`. To
override anything, copy the example and edit it:

```bash
cp .env.example .env
```

| Variable              | Default                                      | Purpose                                                             |
| --------------------- | -------------------------------------------- | ------------------------------------------------------------------- |
| `WEB_PORT`            | `8080`                                       | Host port for the web app                                           |
| `MYSQL_DATABASE`      | `habit_shaper`                               | Database created on first boot                                      |
| `MYSQL_USER`          | `habit`                                      | Application database user                                           |
| `MYSQL_PASSWORD`      | `habit_password`                             | Password of that user                                               |
| `MYSQL_ROOT_PASSWORD` | `root_password`                              | MySQL root password                                                 |
| `JWT_SECRET`          | `dev-only-secret-change-me-before-deploying` | Signs session tokens, at least 32 characters                        |
| `COOKIE_SECURE`       | `false`                                      | `true` when served over HTTPS (adds `Secure` to the session cookie) |

The `MYSQL_*` values are applied only when the volume is created. After changing them, run
`docker compose down -v` (this deletes the data) and start again.

The defaults are for local use. Anywhere else, set real passwords and a random `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

## Tests

| Layer            | What it covers                                                                  | Command                                           |
| ---------------- | ------------------------------------------------------------------------------- | ------------------------------------------------- |
| Unit + component | Streak and weekly-stat rules, schemas, HTTP routes on in-memory repos, React UI | `npm test`                                        |
| Integration      | Real API on real MySQL: concurrency, cascades, cross-user isolation, time zones | `docker compose --profile test run --rm api-test` |
| Browser E2E      | The main user journey in headless Chrome or Edge against the running stack      | `npm run test:e2e`                                |

Unit, component and E2E tests need Node 24 and `npm ci` first. The integration suite needs only
Docker: it builds a test image and runs against a throwaway MySQL on tmpfs, so it never touches
your data.

```bash
npm ci
npm test                    # 191 tests across packages/shared, apps/api, apps/web
npm run test:coverage       # same, with coverage thresholds enforced
npm run typecheck
npm run lint
npm run format:check

docker compose --profile test run --rm api-test    # 9 integration tests

docker compose up -d --build
npm run test:e2e            # 11 steps against http://localhost:8080
```

The E2E script uses the Chrome, Edge or Chromium already installed on the machine and needs no
test framework; see [e2e/README.md](e2e/README.md) for its options.

## Local development

For hot reload, run the API and the web app with Node and keep only MySQL in Docker:

```bash
npm ci
docker run -d --name habit-shaper-mysql -p 3306:3306 \
  -e MYSQL_DATABASE=habit_shaper -e MYSQL_USER=habit -e MYSQL_PASSWORD=habit_password \
  -e MYSQL_ROOT_PASSWORD=root_password mysql:8.4

cp .env.example .env        # then uncomment the DB_* block and set DB_PASSWORD=habit_password
npm run dev -w @habit-shaper/api     # http://localhost:3000/api, migrates on start
npm run dev -w @habit-shaper/web     # http://localhost:5173, proxies /api to :3000
```

The API runs its TypeScript sources directly with Node 24 (type stripping), so it has no build
step. After changing `apps/api/src/db/schema.ts`, generate a migration with
`npm run db:generate -w @habit-shaper/api` and commit the SQL file it writes.

## Project structure

```
compose.yml               db, api, web (+ db-test, api-test under the "test" profile)
packages/shared/          zod schemas, DTO types and date helpers used by both apps
apps/api/                 Hono + Drizzle on Node 24
  drizzle/                generated SQL migrations, applied on boot
  src/lib/                pure domain rules: streaks, weekly stats, passwords, sessions
  src/modules/            auth, habits, goals: routes -> service -> repository
  test/                   integration tests against MySQL
apps/web/                 React 19 + Vite, TanStack Router / Query / Form, Tailwind v4
  src/components/         atoms, molecules, organisms, templates, pages (atomic design)
  src/routes/             file-based routes; they fetch data and render the pages
  src/hooks/              TanStack Query hooks for auth, habits and goals
  nginx.conf              serves the SPA and proxies /api to the API container
e2e/                      browser journey test over the DevTools protocol
docs/                     architecture, data model, API, design, development log
```

## Documentation

- [Architecture](docs/architecture.md): system diagram, layering and technology decisions
- [Data model](docs/data-model.md): ERD, streak and weekly-stat rules, time zones
- [API](docs/api.md): every endpoint, error codes and response shapes
- [Wireframes](docs/design/wireframes.md) and [design system](docs/design/design-system.md)
- [Agentic development log](docs/agentic-development.md): how the project was built with Claude Code, step by step
- [Git history](docs/git-history.md): branches, pull requests and tags

## Screenshots

| Habit detail                                       | Goals                                |
| -------------------------------------------------- | ------------------------------------ |
| ![Habit detail](docs/screenshots/habit-detail.png) | ![Goals](docs/screenshots/goals.png) |

| New habit                                          | Login                                | Mobile                                                     |
| -------------------------------------------------- | ------------------------------------ | ---------------------------------------------------------- |
| ![New habit](docs/screenshots/new-habit-modal.png) | ![Login](docs/screenshots/login.png) | ![Mobile dashboard](docs/screenshots/mobile-dashboard.png) |

## Troubleshooting

- **Port 8080 already in use.** Set `WEB_PORT` (see above).
- **Changed `MYSQL_PASSWORD` and the API cannot connect.** The database was created with the old
  password. Run `docker compose down -v` and start again.
- **Vitest fails with `Cannot read properties of undefined (reading 'config')` on Windows.** The
  terminal's working directory uses a lower-case drive letter (`c:\...`), which makes Vitest load
  itself twice. Open the terminal at `C:\...` (upper case) and run the tests again. Docker, Linux
  and macOS are not affected. The project pins Vitest 4.1.x because 5.1 fails here either way.
- **`npm run test:e2e` cannot find a browser.** Point it at one:
  `BROWSER="/path/to/chrome" npm run test:e2e`.
