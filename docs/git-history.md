# Git History

The project follows the team's `gitflow` skill: one module branch per step of the
[plan](plan.md), conventional commits in English, a pull request per branch merged with a merge
commit, and an annotated SemVer tag on every merge.

## Conventions

| Rule           | Practice                                                                                                    |
| -------------- | ----------------------------------------------------------------------------------------------------------- |
| Branches       | `feat/modul-<step>`, cut from the latest `main`, kept after merge for reference                             |
| Commits        | `type(scope): summary`: `feat`, `fix`, `test`, `docs`, `build`, `chore`; one concern each                   |
| Merge          | Pull request on GitHub, "Create a merge commit" (no squash, no rebase), so each step's commits stay visible |
| Tags           | Annotated `v0.N.0` per step (`Release modul <step>`), `v1.0.0` for the release                              |
| Direct commits | Only the bootstrap commit on `main`; everything else arrives through a pull request                         |
| Last commit    | Each branch ends with a `docs:` commit adding the step to the [development log](agentic-development.md)     |

The first-parent history of `main` therefore reads as a changelog, one merge per step:

```bash
git log --first-parent --oneline main
git log --graph --oneline main          # every commit inside each step
git tag -n1 --sort=v:refname            # one release note per step
```

```
*   Merge pull request #15 from alvanochi/feat/modul-docs-release      v1.0.0
|\
| * chore: final verification pass
| * docs: record git history and agentic workflow
| * docs: write README with setup, env vars and commands
|/
*   Merge pull request #14 from alvanochi/feat/modul-containerization  v0.14.0
|\
| * docs: record containerization step and clean-boot verification
| * ...
|/
*   ...
*   Merge pull request #1 from alvanochi/feat/modul-architecture        v0.1.0
* chore: initialize repository with gitignore and editorconfig
```

## Steps

| #   | Branch                        | PR  | Commits | Tag     |
| --- | ----------------------------- | --- | ------- | ------- |
| 0   | `main` (bootstrap)            | -   | 1       | -       |
| 1   | `feat/modul-architecture`     | #1  | 4       | v0.1.0  |
| 2   | `feat/modul-design-lofi`      | #2  | 2       | v0.2.0  |
| 3   | `feat/modul-data-model`       | #3  | 4       | v0.3.0  |
| 4   | `feat/modul-utils`            | #4  | 6       | v0.4.0  |
| 5   | `feat/modul-api-foundation`   | #5  | 5       | v0.5.0  |
| 6   | `feat/modul-auth`             | #6  | 6       | v0.6.0  |
| 7   | `feat/modul-habits`           | #7  | 4       | v0.7.0  |
| 8   | `feat/modul-goals`            | #8  | 4       | v0.8.0  |
| 9   | `feat/modul-web-foundation`   | #9  | 6       | v0.9.0  |
| 10  | `feat/modul-ui-kit`           | #10 | 6       | v0.10.0 |
| 11  | `feat/modul-design-to-code`   | #11 | 6       | v0.11.0 |
| 12  | `feat/modul-integration`      | #12 | 5       | v0.12.0 |
| 13  | `feat/modul-testing`          | #13 | 5       | v0.13.0 |
| 14  | `feat/modul-containerization` | #14 | 5       | v0.14.0 |
| 15  | `feat/modul-docs-release`     | #15 | 3       | v1.0.0  |

## Who ran git

- **Steps 0 to 4:** the agent prepared each step and handed over the branch name, the exact
  `git add` paths per commit and the commit messages; the developer committed, opened and merged
  the pull requests on GitHub and tagged by hand.
- **Steps 5 to 15:** at the developer's request the agent ran the same flow itself from the CLI,
  under the developer's git identity and GitHub account: commit, push, open the pull request
  through the GitHub REST API, merge it with the merge-commit method, pull `main`, create and push
  the annotated tag. The resulting history has the same shape as the hand-merged steps (same
  "Merge pull request #N from ..." titles), which was an explicit requirement. Commits made by the
  agent carry a `Co-Authored-By: Claude` trailer.

## Differences from the plan

The commit list in [plan.md](plan.md) was written before any code. Commits were adjusted when the
work showed a better split, and the plan table was left as written so the difference stays
visible:

- **Step 4:** the date helpers moved to `packages/shared` during the step (the web app needs
  them too), so the first commit became `test:` without the `api` scope and the date commit
  became `feat(shared)`.
- **Steps 5 to 8:** the API commits follow the layers that were actually built (env config, db,
  middleware, app; repository and service before routes), and the separate "summary and weekly
  stats" commit folded into the habit service commit, where that code lives.
- **Steps 9 to 13:** the UI kit and pages were grouped by atomic level and by feature rather than
  by page, and step 13 gained the browser E2E commit.
- **Every step from 4 on** ends with a `docs:` commit for the development log, which the plan did
  not list.
