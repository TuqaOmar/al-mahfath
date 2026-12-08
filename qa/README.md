# Ma7fath QA

A QA system kept apart from the app's code. It tracks every feature, runs the tests, and reports only real results.

## Structure

| Folder | Contents |
| --- | --- |
| `registry/features.json` | The feature registry (36 features). The single source for features, their roles, files, endpoints, scenarios, tests and open bugs. |
| `registry/features.schema.json` | The registry schema. |
| `scripts/check-registry.mjs` | Checks the registry against the code: every file, tab, route, endpoint and test name it lists must exist. Fails on any mismatch. |
| `scripts/run-node-tests.mjs` | Runs the `node:test` suites and records each test's real outcome in `results/`. A test that can't start (missing package) is `blocked`, never `passed`. |
| `scripts/health.mjs` | Computes each feature's health from the registry and `results/` → `reports/health.json` and `reports/health.md`. |
| `results/` | One JSON per run (date, environment, commit, outcome of every test). |
| `reports/` | Generated reports. |
| `../.github/workflows/qa.yml` | Runs the three scripts on every PR on GitHub (where npm works) and uploads the results. Informational only for now: it doesn't block merging. |

## Adding or changing a feature

Edit `registry/features.json` only, then run:

```bash
node qa/scripts/check-registry.mjs   # the registry matches the code
node qa/scripts/run-node-tests.mjs   # run the tests and save the results
node qa/scripts/health.mjs           # recompute the health of every feature
```

No script needs any extra package, and no feature is hard-coded in the scripts.

## What health means

| Status | Meaning |
| --- | --- |
| passing | Every test linked to the feature ran and passed |
| partial | Some passed; the rest are blocked or haven't run |
| failing | At least one test failed |
| blocked | Its tests were attempted but couldn't start (a missing package, for example) |
| not-run | It has tests, but they haven't run in any recorded run yet |
| untested | No automated test exists for it |

## Phase 1 report: discovery and feature inventory (2026-12-08)

**Done**

- A full inventory of the code: 3 routes (`/`, `/wizard`, `/dashboard`, plus 404), 4 roles, 28 dashboard tabs, 64 server endpoints, 9 `node:test` test files (≈83 tests), and 4 Playwright files (12 tests).
- A registry of 36 features covering every role, with 49 links to existing tests. `check-registry` passes with 0 errors.
- A test runner and a health calculator that store only real results, plus a GitHub workflow that runs them.

**Actual execution results**

| Environment | Passed | Failed | Couldn't start | Note |
| --- | --- | --- | --- | --- |
| GitHub Actions (PR #21) | 42 | 0 | 0 | Every `node:test` suite ran fully: recitation-engine 18, security 9, api-security 5, emulator-safety 3, page-map 4, account-deletion 2, rate-limit 1 |
| Claude's environment (no npm) | 7 | 0 | 5 files | Missing packages: `@google/genai`, `firebase-admin`, `express` |

Not run anywhere yet: the Firebase Emulator tests (27 in `firebase-emulator`, 14 in `firebase-browser`) and the 12 Playwright tests.

Feature health after the GitHub run: 5 passing · 8 partial · 15 not-run · 8 untested. The 8 untested features: Google sign-in, the onboarding wizard, mind maps, similar verses, the tajweed lab, localization, the PWA, and the Capacitor apps.

**Not done in this phase**

- The dashboard (phase 3), the database schema (phase 2), and every later phase.
- The Emulator and Playwright tests aren't wired into the workflow yet (phases 5 and 6).

**Notable issues found during discovery**

- `VITE_GEMINI_API_KEY` is shipped in the site's public JS files.
- No test covers Google sign-in, which is the most recent problem area.
- Teachers aren't notified when a session is submitted.
- `package-lock.json` is out of sync with `package.json` (it's missing `@axe-core/playwright` and `axe-core`), so `npm ci` fails. The workflow uses `npm install` until the lock file is regenerated.
