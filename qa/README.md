# Ma7fath QA

A QA system kept apart from the app's code. It tracks every feature, runs the tests, and reports only real results. The design is in [`ARCHITECTURE.md`](./ARCHITECTURE.md).

## Structure

| Folder | Contents |
| --- | --- |
| `registry/features.json` | The feature registry (36 features). The single source for features, their roles, files, endpoints, scenarios, tests and open bugs. |
| `bugs/bugs.json` | The bug register (8 open bugs). Every bug has an ID, severity, priority, steps, expected/actual, evidence, suspected root cause, suggested fix, and verification. Features reference bugs by ID. |
| `schema/` | Schemas for features, bugs, and runs; `lib/schema.mjs` validates them without dependencies. |
| `scripts/validate.mjs` | Validates every data file against its schema and checks the links: every bug in a feature exists and is open, no duplicate IDs, no duplicate bugs (fingerprint). |
| `scripts/check-registry.mjs` | Checks the registry against the code: every file, tab, route, endpoint and test name it lists must exist. Fails on any mismatch. |
| `scripts/run-node-tests.mjs` | Runs the `node:test` suites and records each test's real outcome in `results/`. A test that can't start (missing package) is `blocked`, never `passed`. |
| `scripts/health.mjs` | Computes each feature's health from the registry and `results/` → `reports/health.json` and `reports/health.md`. |
| `dashboard/template.html` + `scripts/build-dashboard.mjs` | The QA dashboard: a single self-contained page (`dashboard/index.html`) generated from the registry, bugs, health, and runs. It computes no numbers of its own. |
| `results/` | One JSON per run (date, environment, commit, outcome of every test). |
| `reports/` | Generated reports. |
| `../.github/workflows/qa.yml` | Runs the three scripts on every PR on GitHub (where npm works) and uploads the results. Informational only for now: it doesn't block merging. |

## Adding or changing a feature

Edit `registry/features.json` (or `bugs/bugs.json` for a bug) only, then run:

```bash
node qa/scripts/validate.mjs         # the data files are valid and linked
node qa/scripts/check-registry.mjs   # the registry matches the code
node qa/scripts/run-node-tests.mjs   # run the tests and save the results
node qa/scripts/health.mjs           # recompute the health of every feature
node qa/scripts/build-dashboard.mjs  # rebuild the dashboard page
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

Beside health, every feature has a **risk** = the worst open bug against it. A feature can be passing at critical risk (SEC-01: its tests pass, but the Gemini key is exposed).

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

## Phase 2 report: QA architecture and data schema (2026-12-08)

**Decision:** results are stored as JSON files in the repository, and the dashboard is a separate page (not inside the admin account).

**Done**

- `ARCHITECTURE.md`: modules, data flow, rules, agent design, and the bug lifecycle.
- Schemas for runs, bugs, and features, plus a dependency-free validator (`lib/schema.mjs`).
- A central bug register with 8 bugs (1 critical, 3 high, 3 medium, 1 low), linked to their features by ID. The two Capacitor bugs that appeared twice now each have a single entry linked to both features.
- `validate.mjs` checks the data and the links between them, and now runs in the workflow before everything else.
- A new **risk** column beside health in the report.
- 5 tests for the validator itself (`qa/tests/schema.test.js`).

**Actual execution results (Claude's environment)**

- `validate.mjs`: 0 errors (36 features, 8 bugs, 2 runs).
- `check-registry.mjs`: 0 errors.
- `qa/tests/schema.test.js`: 5 out of 5 passed.
- GitHub Actions (PR #21): validate and check-registry 0 errors, **47 tests passed, 0 failed** (the 42 from before plus the validator's 5).

**Not done:** the dashboard (phase 3) and the runner adapters beyond `node:test`.

## Phase 3 report: the dashboard (2026-12-08)

**Done**

- `dashboard/index.html`: one self-contained page (RTL, Arabic, light and dark), generated by `build-dashboard.mjs` from the JSON files only. It's also built in every workflow run and attached to its artifact.
- The headline states the finding from the data. Six figures: features, features with tests, passed, failed, blocked, critical or high bugs.
- **Feature map:** 36 squares grouped by area, coloured by health, outlined by risk. Each opens the feature's page.
- **Feature table** with filters: search, role, health, risk, test type, environment, and date of last run.
- **Coverage by role**, latest runs, test layers (wired only if a run used it), mobile testing status, and AI agent activity (empty until phase 8).
- **Open bugs** with full details: steps, expected and actual, root cause, fix, evidence, verification.
- **A page per feature (`#f-ID`)** with its tests and their latest result, execution history per run, bugs, scenarios, and where it lives in the code. Screenshots and traces will show here from phase 6.

**Actual checks**

- Built from 3 runs, 36 features, and 8 bugs.
- The page script passed a syntax check and ran in Node with a minimal stand-in for the page: it filled 36 table rows, the 36 tiles, and a feature page with no errors.
- **Not checked visually in a browser:** the browser here isn't signed in to Claude. A published copy is in Claude for viewing.

## Fixes and wiring (2026-12-09, PR #22)

**Fixed bugs:** BUG-002 (lock file regenerated on Linux), BUG-006 (teacher notification), BUG-007 (last-admin protection on the server and in the rules), and BUG-008 (12-week growth table). The code part of BUG-001 is done; the key itself still has to be revoked and removed from Vercel.

**Test layers now wired into the workflow:** build plus the bundle secret scan, npm audit, the Firebase Emulator (API and rules), the Emulator in a real browser, and Playwright against a local server.

**Last run ([48229548389](https://github.com/TuqaOmar/al-mahfath/actions/runs/48229548389)): 99 passed, 12 failed.**

| Layer | Result |
| --- | --- |
| node:test | 49/49 passed |
| Build and bundle secrets | 3/3 passed |
| Firebase Emulator | 28/28 passed, including the new tests for 006, 007 and 008 |
| Playwright | 12/12 passed (desktop and mobile) |
| npm audit | Failed: 5 high (BUG-009) |
| Emulator in the browser | 4/14 passed; the suite is out of date with the UI (BUG-011) |

**New bugs found:**

- BUG-009: npm audit reports 5 high-severity advisories.
- BUG-010: the Capacitor app sends its server requests to its own localhost instead of the site.
- BUG-011: the browser test suite is out of date with the UI.

## The remaining bugs (2026-12-09, PRs #22 and #23)

**Last run ([48387432341](https://github.com/TuqaOmar/al-mahfath/actions/runs/48387432341)): 111 passed, 0 failed.** Every layer is green, including the Android build and all 14 browser tests.

| Bug | Status |
| --- | --- |
| BUG-009 vulnerabilities | Fixed: production audit is 0. Overrides for `@grpc/grpc-js` and `tar`, and `@capacitor/cli` is now a devDependency |
| BUG-011 browser tests | Fixed: 14/14. Test 5 assumed page 2 and everything after it failed with it; logout didn't wait for sign-out |
| BUG-010 the app's API | Code done (`nativeApi.js`); not tried on a device |
| BUG-004 Google in the app | Code done; still needs `google-services.json` and the SHA-1 fingerprint |
| BUG-005 notifications in the app | Code done for Android; still needs `google-services.json` |
| BUG-001 Gemini key | Code done; the key itself still has to be revoked and removed from Vercel |
| BUG-003 git history | Waiting for the owner's decision |

`health.mjs`: a whole-suite failure (for example, a web server that never started) is now superseded by any later run of the same runner.
