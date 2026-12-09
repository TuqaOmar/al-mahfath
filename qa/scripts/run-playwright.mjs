#!/usr/bin/env node
// Runs the Playwright suite with the JSON reporter and stores each test's real outcome
// (per project, e.g. desktop and mobile) in qa/results/. Screenshots and traces of
// failures stay in test-results/ and are listed on the test as artifacts.
// Usage: node qa/scripts/run-playwright.mjs [--env ci] [extra playwright args...]
import { spawnSync } from 'node:child_process';
import { writeFileSync, mkdirSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const args = process.argv.slice(2);
const envIdx = args.indexOf('--env');
const env = envIdx >= 0 ? args.splice(envIdx, 2)[1] : (process.env.QA_ENV || 'local');
const report = join(root, 'test-results', 'qa-playwright.json');
mkdirSync(dirname(report), { recursive: true });

const started = Date.now();
const run = spawnSync('npx', ['playwright', 'test', '--reporter=json', ...args], {
  cwd: root, encoding: 'utf8', timeout: 45 * 60 * 1000, maxBuffer: 256 * 1024 * 1024,
  env: { ...process.env, PLAYWRIGHT_JSON_OUTPUT_NAME: report }
});
const STATUS = { passed: 'passed', expected: 'passed', failed: 'failed', timedOut: 'failed', interrupted: 'failed', unexpected: 'failed', flaky: 'passed', skipped: 'skipped' };
const byFile = new Map();
let parsed = null;
try { parsed = JSON.parse(readFileSync(report, 'utf8')); } catch { /* no report: recorded below */ }

const walk = (suite, titles = []) => {
  const here = suite.title && !/\.(spec|test)\.[tj]s$/.test(suite.title) ? [...titles, suite.title] : titles;
  for (const spec of suite.specs || []) {
    const file = join('e2e', spec.file || suite.file || '').replace(/\\/g, '/');
    for (const t of spec.tests || []) {
      const last = (t.results || []).at(-1) || {};
      const status = t.status === 'skipped' ? 'skipped' : STATUS[t.status] || STATUS[last.status] || 'failed';
      const artifacts = (last.attachments || []).map((a) => a.path && relative(root, a.path)).filter(Boolean);
      const reason = status === 'failed' ? String(last.error?.message || '').replace(/\u001b\[[0-9;]*m/g, '').split('\n')[0].slice(0, 300) : null;
      const list = byFile.get(file) || [];
      list.push({ name: `${[...here, spec.title].join(' › ')} [${t.projectName}]`, status, ...(reason ? { reason } : {}), ...(artifacts.length ? { artifacts } : {}) });
      byFile.set(file, list);
    }
  }
  for (const child of suite.suites || []) walk(child, here);
};
for (const suite of parsed?.suites || []) walk(suite);

const results = [...byFile].map(([file, tests]) => ({ file, runner: 'playwright', durationMs: Date.now() - started, exitCode: run.status, blockedBy: null, tests }));
if (!results.length || run.status) {
  console.log('::group::playwright output (last 60 lines)');
  console.log(`${run.stdout || ''}\n${run.stderr || ''}`.trim().split('\n').slice(-60).join('\n'));
  console.log('::endgroup::');
}
if (!results.length) {
  const tail = `${run.stdout || ''}\n${run.stderr || ''}`.trim().split('\n').slice(-3).join(' | ').slice(0, 300);
  const missing = /Cannot find (?:package|module)|Executable doesn't exist/.test(tail);
  results.push({ file: 'e2e', runner: 'playwright', durationMs: Date.now() - started, exitCode: run.status, blockedBy: missing ? tail : null,
    tests: [{ name: 'e2e', status: missing ? 'blocked' : 'failed', reason: tail || `playwright exited ${run.status}` }] });
}
for (const r of results) {
  const c = (s) => r.tests.filter((t) => t.status === s).length;
  console.log(`${r.file}: ${c('passed')} passed, ${c('failed')} failed, ${c('blocked')} blocked, ${c('skipped')} skipped`);
}
const stamp = new Date().toISOString();
const record = { executedAt: stamp, environment: env, node: process.version, commit: spawnSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: root, encoding: 'utf8' }).stdout.trim() || null, results };
mkdirSync(join(root, 'qa/results'), { recursive: true });
const name = `${stamp.replace(/[:.]/g, '-')}-${env}-playwright.json`;
writeFileSync(join(root, 'qa/results', name), JSON.stringify(record, null, 2) + '\n');
console.log(`Saved qa/results/${name}`);
