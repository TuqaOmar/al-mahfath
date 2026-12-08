#!/usr/bin/env node
// Runs the node:test suites one file at a time and stores every test's real outcome
// in qa/results/<timestamp>-<env>.json. A file that cannot start because a package
// is missing is recorded as "blocked", never as passed or failed.
// Usage: node qa/scripts/run-node-tests.mjs [--env local] [files...]
import { spawnSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const args = process.argv.slice(2);
const envIdx = args.indexOf('--env');
const env = envIdx >= 0 ? args.splice(envIdx, 2)[1] : (process.env.QA_ENV || 'local');
const DEFAULT_FILES = [
  'tests/recitation-engine.test.js', 'tests/page-map.test.js', 'tests/rate-limit.test.js',
  'tests/account-deletion.test.js', 'tests/security.test.js', 'tests/api-security.test.js',
  'tests/emulator-safety.test.js', 'qa/tests/schema.test.js'
];
const files = args.length ? args : DEFAULT_FILES;

const results = [];
for (const file of files) {
  const started = Date.now();
  const run = spawnSync(process.execPath, ['--test', '--test-reporter=tap', file], { cwd: root, encoding: 'utf8', timeout: 15 * 60 * 1000 });
  const out = `${run.stdout || ''}\n${run.stderr || ''}`;
  const missing = out.match(/Cannot find (?:package|module) '([^']+)'/);
  const tests = [];
  // Top-level TAP lines only ("ok 1 - name" / "not ok 2 - name"); subtests are indented.
  const lines = out.split('\n');
  lines.forEach((line, i) => {
    const m = line.match(/^(not ok|ok) \d+ - (.+?)(?:\s+#\s*(SKIP|TODO).*)?$/);
    if (!m) return;
    const name = m[2].trim();
    let status = m[3] ? 'skipped' : m[1] === 'ok' ? 'passed' : 'failed';
    let reason = null;
    if (status === 'failed') {
      // The failure's diagnostics are the indented lines up to the next top-level line.
      let j = i + 1;
      const diag = [];
      while (j < lines.length && /^\s/.test(lines[j])) diag.push(lines[j++]);
      const text = diag.join('\n');
      const pkg = text.match(/Cannot find (?:package|module) '([^']+)'/);
      if (pkg) { status = 'blocked'; reason = `missing package ${pkg[1]}`; }
      // The whole file failed to load (its own name is the test name): blame the import.
      else if (missing && name === file) { status = 'blocked'; reason = `missing package ${missing[1]}`; }
      else reason = (text.match(/error: ['|]?\s*(.+)/) || [])[1]?.slice(0, 300) || null;
    }
    tests.push({ name, status, ...(reason ? { reason } : {}) });
  });
  if (!tests.length) tests.push({ name: file, status: missing ? 'blocked' : 'failed' });
  results.push({
    file, runner: 'node:test', durationMs: Date.now() - started, exitCode: run.status,
    blockedBy: missing ? `missing package ${missing[1]}` : null, tests
  });
  const count = (s) => tests.filter((t) => t.status === s).length;
  console.log(`${file}: ${count('passed')} passed, ${count('failed')} failed, ${count('blocked')} blocked, ${count('skipped')} skipped`);
}

const stamp = new Date().toISOString();
const record = { executedAt: stamp, environment: env, node: process.version, commit: spawnSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: root, encoding: 'utf8' }).stdout.trim() || null, results };
mkdirSync(join(root, 'qa/results'), { recursive: true });
const name = `${stamp.replace(/[:.]/g, '-')}-${env}.json`;
writeFileSync(join(root, 'qa/results', name), JSON.stringify(record, null, 2) + '\n');
console.log(`Saved qa/results/${name}`);
