# Agentic Development Log

This project was built with **Claude Code** (Opus) acting as a pair programmer, with the developer
driving decisions, reviewing every step, and making every commit by hand.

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
3. **Stepper execution.** Each step is implemented, verified, then handed to the developer with the
   branch name, the exact `git add` paths per commit, and commit messages. The agent never runs git.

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
