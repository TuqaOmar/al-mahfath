#!/usr/bin/env node
// Computes each feature's health from the registry and the real results in qa/results/.
// Nothing is estimated: a test that never ran is "not-run", a test that could not
// start is "blocked". Writes qa/reports/health.json and qa/reports/health.md.
import { readFileSync, readdirSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const registry = JSON.parse(readFileSync(join(root, 'qa/registry/features.json'), 'utf8'));
const dir = join(root, 'qa/results');
const runs = existsSync(dir)
  ? readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')))
      .sort((a, b) => a.executedAt.localeCompare(b.executedAt))
  : [];

// Latest outcome per (file, test name); later runs overwrite earlier ones.
const latest = new Map();
for (const run of runs) for (const r of run.results) for (const t of r.tests) {
  latest.set(`${r.file}\u0000${t.name}`, { file: r.file, name: t.name, status: t.status, reason: t.reason || r.blockedBy || null, executedAt: run.executedAt, environment: run.environment, commit: run.commit });
}
const outcomes = [...latest.values()];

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
  return {
    id: f.id, name: f.name, nameAr: f.nameAr, roles: f.roles, priority: f.priority, health, lastExecuted,
    tests: { referenced: refs.length, passed: count('passed'), failed: count('failed'), blocked: count('blocked'), notRun },
    openBugs: f.openBugs,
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
  openBugs: features.reduce((n, f) => n + f.openBugs.length, 0)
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
  `Executed tests: ${summary.executedTests.passed} passed, ${summary.executedTests.failed} failed, ${summary.executedTests.blocked} blocked · Open bugs: ${summary.openBugs}`,
  '',
  '| ID | Feature | Priority | Health | Passed | Failed | Blocked | Not run | Last executed | Open bugs |',
  '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
  ...features.map((f) => `| ${f.id} | ${f.nameAr} / ${f.name} | ${f.priority} | ${ICON[f.health]} ${f.health} | ${f.tests.passed} | ${f.tests.failed} | ${f.tests.blocked} | ${f.tests.notRun} | ${f.lastExecuted ? f.lastExecuted.slice(0, 10) : '—'} | ${f.openBugs.length} |`),
  ''
].join('\n');
writeFileSync(join(root, 'qa/reports/health.md'), md);
console.log(`Health: ${JSON.stringify(summary.byHealth)}; tests ${JSON.stringify(summary.executedTests)}`);
