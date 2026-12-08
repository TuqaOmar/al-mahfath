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

**Actual execution results (Claude's environment, commit 41046b9)**

npm doesn't work in this environment, so only the tests that need no packages could run:

- 7 tests passed: page-map (4), rate-limit (1), emulator-safety (2).
- 0 tests failed.
- 5 test files couldn't start for missing packages (`@google/genai`, `firebase-admin`, `express`): recitation-engine, security, api-security, account-deletion, and one emulator-safety test.
- Not run: the Firebase Emulator, browser, and Playwright tests.

Feature health: 1 passing · 2 partial · 10 blocked · 15 not-run · 8 untested. The 8 untested features: Google sign-in, the onboarding wizard, mind maps, similar verses, the tajweed lab, localization, the PWA, and the Capacitor apps.

**Not done in this phase**

- The dashboard (phase 3), the database schema (phase 2), and every later phase.
- No actual run on GitHub yet: the workflow runs when the PR opens.

**Notable issues found during discovery**

- `VITE_GEMINI_API_KEY` is shipped in the site's public JS files.
- No test covers Google sign-in, which is the most recent problem area.
- Teachers aren't notified when a session is submitted.
- `package-lock.json` is out of sync with `package.json` (it's missing `@axe-core/playwright` and `axe-core`), so `npm ci` fails. The workflow uses `npm install` until the lock file is regenerated.
