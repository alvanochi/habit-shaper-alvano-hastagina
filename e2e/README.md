# Browser E2E

`browser-flow.mjs` walks the main user journey in a real browser against a running stack:
register, create build and break habits, check in, relapse and undo, open a habit's history,
create a goal, log out, fail and then succeed a login. It needs only Node 22+ and a local
Chrome, Edge or Chromium (no test framework, no downloads): it launches the browser headless
with a fresh profile and drives it over the DevTools protocol.

```bash
docker compose up -d                 # stack on http://localhost:8080
npm run test:e2e                      # same as: node e2e/browser-flow.mjs

# against the dev servers, saving screenshots
node e2e/browser-flow.mjs --base http://localhost:5173 --shots ./e2e-shots

# browser in a non-standard place
BROWSER=/usr/bin/chromium npm run test:e2e
```

Each run registers a new `e2e-<timestamp>@example.com` user, so it can run against a database
that already has data. Exit code 0 means every step passed; on failure it prints the step and, with
`--shots`, saves `e2e-failure.png`.
