#!/usr/bin/env node
// Computes each feature's health from the registry and the real results in qa/results/.
// Nothing is estimated: a test that never ran is "not-run", a test that could not
// start is "blocked". Writes qa/reports/health.json and qa/reports/health.md.
import { readFileSync, readdirSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const registry = JSON.parse(readFileSync(join(root, 'qa/registry/features.json'), 'utf8'));
const bugIndex = new Map(JSON.parse(readFileSync(join(root, 'qa/bugs/bugs.json'), 'utf8')).bugs.map((b) => [b.id, b]));
const dir = join(root, 'qa/results');
const runs = existsSync(dir)
  ? readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')))
      .sort((a, b) => a.executedAt.localeCompare(b.executedAt))
  : [];

// Each test file counts from its most recent run only: a later run of a file replaces
// every earlier outcome of that file (so a file that was blocked and later ran fully
// keeps no stale "blocked" entry).
const latestByFile = new Map();
// Keyed by file + runner: one file can carry several checks (run-checks.mjs: build and npm-audit).
for (const run of runs) {
  // A whole-suite failure (one entry named after the suite, e.g. Playwright's web server never
  // started) is superseded by any later run of the same runner, even if that run reports per file.
  for (const runner of new Set(run.results.map((r) => r.runner))) {
    for (const [key, { r }] of latestByFile) {
      if (r.runner === runner && r.tests.length === 1 && r.tests[0].name === r.file && !run.results.some((x) => x.file === r.file)) latestByFile.delete(key);
    }
  }
  for (const r of run.results) latestByFile.set(`${r.file}\u0000${r.runner}`, { run, r });
}
const outcomes = [...latestByFile.values()].flatMap(({ run, r }) => r.tests.map((t) => ({
  file: r.file, name: t.name, status: t.status, reason: t.reason || r.blockedBy || null,
  executedAt: run.executedAt, environment: run.environment, commit: run.commit
})));

function matchRef(ref) {
  // A file that failed to load is recorded under its own name and stands for all its tests.
  const inFile = outcomes.filter((o) => o.file === ref.file);
  if (!ref.match) return inFile;
  const named = inFile.filter((o) => o.name.includes(ref.match));
  return named.length ? named : inFile.filter((o) => o.name === ref.file);
}

const features = registry.features.map((f) => {
  const refs = (f.tests || []).map((ref) => ({ ...ref, outcomes: matchRef(ref) }));
  const all = refs.flatMap((r) => r.outcomes);
  const count = (s) => all.filter((o) => o.status === s).length;
  const notRun = refs.filter((r) => !r.outcomes.length).length;
  let health;
  if (!refs.length) health = 'untested';
  else if (count('failed')) health = 'failing';
  else if (!all.length) health = 'not-run';
  else if (count('passed') && !count('blocked') && !notRun) health = 'passing';
  else if (count('passed')) health = 'partial';
  else health = 'blocked';
  const lastExecuted = all.map((o) => o.executedAt).sort().pop() || null;
  // Tests passing says nothing about known bugs: risk = the worst open bug, shown beside health.
  const RANK = ['critical', 'high', 'medium', 'low'];
  const risk = f.openBugs.map((id) => bugIndex.get(id)?.severity).filter(Boolean).sort((a, b) => RANK.indexOf(a) - RANK.indexOf(b))[0] || 'none';
  return {
    id: f.id, name: f.name, nameAr: f.nameAr, roles: f.roles, priority: f.priority, health, risk, lastExecuted,
    tests: { referenced: refs.length, passed: count('passed'), failed: count('failed'), blocked: count('blocked'), notRun },
    openBugs: f.openBugs.map((id) => ({ id, severity: bugIndex.get(id)?.severity, title: bugIndex.get(id)?.title })),
    details: refs.map((r) => ({ file: r.file, match: r.match, outcomes: r.outcomes.map(({ name, status, reason, executedAt }) => ({ name, status, reason, executedAt })) }))
  };
});

const tally = (key) => features.reduce((acc, f) => ({ ...acc, [f[key]]: (acc[f[key]] || 0) + 1 }), {});
const summary = {
  generatedAt: new Date().toISOString(),
  runs: runs.map((r) => ({ executedAt: r.executedAt, environment: r.environment, commit: r.commit })),
  features: features.length,
  byHealth: tally('health'),
  executedTests: { passed: outcomes.filter((o) => o.status === 'passed').length, failed: outcomes.filter((o) => o.status === 'failed').length, blocked: outcomes.filter((o) => o.status === 'blocked').length },
  openBugs: [...bugIndex.values()].filter((b) => ['open', 'in-progress'].includes(b.status)).reduce((acc, b) => ({ ...acc, [b.severity]: (acc[b.severity] || 0) + 1 }), {})
};

mkdirSync(join(root, 'qa/reports'), { recursive: true });
writeFileSync(join(root, 'qa/reports/health.json'), JSON.stringify({ summary, features }, null, 2) + '\n');

const ICON = { passing: '🟢', partial: '🟡', failing: '🔴', blocked: '⛔', 'not-run': '⚪', untested: '⚫' };
const md = [
  '# Ma7fath QA — feature health',
  '',
  `Generated ${summary.generatedAt} from ${runs.length} run(s). Only executed tests count; nothing is estimated.`,
  '',
  `Features: ${summary.features} · ` + Object.entries(summary.byHealth).map(([k, v]) => `${ICON[k]} ${k} ${v}`).join(' · '),
  `Executed tests: ${summary.executedTests.passed} passed, ${summary.executedTests.failed} failed, ${summary.executedTests.blocked} blocked · Open bugs: ${Object.entries(summary.openBugs).map(([k, v]) => `${k} ${v}`).join(', ') || 'none'}`,
  '',
  '| ID | Feature | Priority | Health | Risk (worst open bug) | Passed | Failed | Blocked | Not run | Last executed | Open bugs |',
  '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
  ...features.map((f) => `| ${f.id} | ${f.nameAr} / ${f.name} | ${f.priority} | ${ICON[f.health]} ${f.health} | ${f.risk} | ${f.tests.passed} | ${f.tests.failed} | ${f.tests.blocked} | ${f.tests.notRun} | ${f.lastExecuted ? f.lastExecuted.slice(0, 10) : '—'} | ${f.openBugs.map((b) => b.id).join(', ') || '—'} |`),
  ''
].join('\n');
writeFileSync(join(root, 'qa/reports/health.md'), md);
console.log(`Health: ${JSON.stringify(summary.byHealth)}; tests ${JSON.stringify(summary.executedTests)}`);
