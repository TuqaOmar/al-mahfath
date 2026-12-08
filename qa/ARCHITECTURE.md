# Ma7fath QA architecture

The QA system lives entirely under `qa/` (plus `.github/workflows/qa.yml`). It never imports app code at runtime and never writes to production. Data is plain JSON in the repository (decision 2026-12-08: files in the repo, dashboard as a separate page), so every result, bug and change is reviewed in pull requests and kept in git history.

## Modules

| Module | Folder | Responsibility | Status |
| --- | --- | --- | --- |
| Feature registry | `qa/registry/` | Every feature: roles, files, endpoints, scenarios, test links, open bug ids | ✅ Phase 1 |
| Bug register | `qa/bugs/` | Every bug: severity, priority, steps, expected/actual, evidence, root cause, fix, verification. Duplicates detected by `fingerprint` | ✅ Phase 2 |
| Schemas | `qa/schema/` | `features`, `bugs`, `run` JSON schemas; `qa/lib/schema.mjs` validates them without dependencies | ✅ Phase 2 |
| Test runners | `qa/scripts/run-*.mjs` | One adapter per runner, each writing the same `run` format. Now: `node:test`. Planned: Vitest, Supertest, Firebase Emulator, Playwright, Maestro, axe, Lighthouse, visual, npm audit | 🟡 node:test only |
| Result storage | `qa/results/` | One immutable JSON per run (`<timestamp>-<environment>.json`). Never edited by hand | ✅ |
| Artifacts | `qa/artifacts/` | Screenshots, logs, Playwright traces referenced by runs and bugs (large files stay in CI artifacts; only paths/URLs are stored) | ⏳ Phase 6 |
| Health and reporting | `qa/scripts/health.mjs`, `qa/reports/` | Feature health from real results + risk from open bugs; JSON for the dashboard, Markdown for PRs | ✅ |
| Orchestration | `.github/workflows/qa.yml` | Runs validate → registry check → runners → health on every PR | 🟡 informational, not blocking |
| Dashboard | `qa/dashboard/` (Phase 3) | Static page that reads `qa/reports/health.json`, `qa/bugs/bugs.json` and `qa/results/`; published as a separate page, not inside the app | ⏳ Phase 3 |
| AI agents | `qa/agents/` (Phase 8) | Scripts that read the files above and propose changes as pull requests | ⏳ Phase 8 |

## Data flow

1. A runner executes a suite and writes `qa/results/<run>.json` (format: `qa/schema/run.schema.json`).
2. `validate.mjs` checks every data file against its schema and the links between them (feature ↔ bug, duplicate fingerprints).
3. `check-registry.mjs` checks the registry against the code (files, tabs, routes, endpoints, test names).
4. `health.mjs` joins registry + latest result per test file + open bugs → `qa/reports/health.json` / `health.md`.
5. The dashboard (phase 3) renders `health.json`, bugs and runs. It computes nothing itself, so it can't show a number that didn't come from a run.

## Rules every module follows

- **Real results only:** a test that didn't start is `blocked`, one that never ran is `not-run`, a feature with no test is `untested`. No estimates or placeholders.
- **Each test file counts from its latest run:** a later run replaces all earlier outcomes for that file.
- **Health and risk are separate:** health comes from tests; risk is the worst open bug. A feature can be `passing` at `critical` risk.
- **No production writes:** destructive suites run only against the Firebase Emulator or isolated test projects with seeded data and test accounts.
- **Secrets stay server-side:** AI calls by agents run in GitHub Actions with keys from repository secrets, never `VITE_` variables or files served to browsers.
- **Humans approve:** agents open pull requests; a person reviews AI-written tests before they become trusted regression tests, and approves any fix or deploy.
- **Extensible without engine changes:** a new feature or bug is a JSON edit; a new test type is a new runner adapter that writes the same `run` format.

## Agents (design for phase 8)

Each agent is a script in `qa/agents/` with the same shape: read the JSON files, do one job, write a report under `qa/reports/agents/`, and propose changes only as a pull request.

| Agent | Reads | Writes / proposes |
| --- | --- | --- |
| Feature discovery | git diff, `check-registry` warnings | New/changed registry entries |
| Test planning | Registry scenarios, code | Draft tests marked `untrusted` until reviewed |
| Test execution | Changed files → affected features | Runs the matching runners |
| Exploratory testing | Running app on the emulator | New bug candidates with evidence |
| Bug investigator | Failed tests, logs, traces | Root cause and suggested fix on the bug |
| Regression | Features touched by a PR | Re-runs their tests; flags new failures |
| Reporting | Everything above | `health.json`, PR summary, dashboard data |

## Bug lifecycle

`open` → `in-progress` → `fixed` (with `fixedIn`) → `verified` (only with a passing run as `verification.evidence`). `wontfix` and `duplicate` (with `duplicateOf`) are closed states. A bug's `fingerprint` (`<kind>:<what>`) is checked for duplicates before it's added.
