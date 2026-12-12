#!/usr/bin/env node
// Runs node:test suites and stores every test's real outcome in
// qa/results/<timestamp>-<env>.json. A suite that cannot start because a package is
// missing is recorded as "blocked", never as passed or failed.
//
// Usage:
//   node qa/scripts/run-node-tests.mjs [--env local] [files...]
//     runs each file on its own with `node --test`.
//   node qa/scripts/run-node-tests.mjs --env ci --runner firebase-emulator \
//        --files tests/emulator-safety.test.js,tests/firebase-emulator.test.js --command "npm run test:emulator"
//     runs one command that prints TAP for several files (e.g. inside the Firebase
//     emulators) and gives each test to the file whose source contains its title.
import { spawnSync } from 'node:child_process';
import { writeFileSync, mkdirSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseTap } from '../lib/tap.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const args = process.argv.slice(2);
const take = (flag) => { const i = args.indexOf(flag); return i >= 0 ? args.splice(i, 2)[1] : null; };
const env = take('--env') || process.env.QA_ENV || 'local';
const command = take('--command');
const runner = take('--runner') || 'node:test';
const filesArg = take('--files');
const DEFAULT_FILES = [
  'tests/recitation-engine.test.js', 'tests/page-map.test.js', 'tests/rate-limit.test.js', 'tests/review-reminders.test.js',
  'tests/account-deletion.test.js', 'tests/security.test.js', 'tests/api-security.test.js',
  'tests/emulator-safety.test.js', 'tests/env-exposure.test.js', 'qa/tests/schema.test.js'
].filter((f) => existsSync(join(root, f)));
const count = (tests, s) => tests.filter((t) => t.status === s).length;
const log = (file, tests) => console.log(`${file}: ${count(tests, 'passed')} passed, ${count(tests, 'failed')} failed, ${count(tests, 'blocked')} blocked, ${count(tests, 'skipped')} skipped`);

const results = [];
if (command) {
  const files = (filesArg || '').split(',').map((f) => f.trim()).filter(Boolean);
  if (!files.length) throw new Error('--command needs --files');
  const started = Date.now();
  // NODE_TEST_REPORTER isn't read by node, so the command must print TAP (node --test does when not on a TTY).
  const run = spawnSync(command, { cwd: root, encoding: 'utf8', shell: true, timeout: 45 * 60 * 1000, maxBuffer: 256 * 1024 * 1024 });
  const out = `${run.stdout || ''}\n${run.stderr || ''}`;
  process.stdout.write(out.split('\n').filter((l) => /^(not )?ok \d+ - /.test(l)).join('\n') + '\n');
  if (run.status) {
    // Show the failure diagnostics (indented lines after each "not ok") and the tail of the output.
    const lines = out.split('\n');
    const diag = lines.flatMap((l, i) => /^not ok \d+ - /.test(l) ? lines.slice(i, i + 40) : []);
    console.log('::group::failure details'); console.log([...diag, '--- tail ---', ...lines.slice(-30)].join('\n')); console.log('::endgroup::');
  }
  const { tests, missing } = parseTap(out);
  const sources = Object.fromEntries(files.map((f) => [f, existsSync(join(root, f)) ? readFileSync(join(root, f), 'utf8') : '']));
  for (const file of files) {
    const own = tests.filter((t) => (files.find((f) => sources[f].includes(t.name)) || files[files.length - 1]) === file);
    // Nothing parsed at all: the command itself failed (emulator didn't start, etc.).
    const list = tests.length ? own : [{ name: file, status: missing ? 'blocked' : 'failed', reason: missing ? `missing package ${missing}` : `command exited ${run.status}: ${out.trim().split('\n').slice(-3).join(' | ').slice(0, 300)}` }];
    results.push({ file, runner, durationMs: Date.now() - started, exitCode: run.status, blockedBy: missing ? `missing package ${missing}` : null, tests: list });
    log(file, list);
  }
} else {
  const files = args.length ? args : DEFAULT_FILES;
  for (const file of files) {
    const started = Date.now();
    const run = spawnSync(process.execPath, ['--test', '--test-reporter=tap', file], { cwd: root, encoding: 'utf8', timeout: 15 * 60 * 1000 });
    const out = `${run.stdout || ''}\n${run.stderr || ''}`;
    const { tests, missing } = parseTap(out, { fileName: file });
    const list = tests.length ? tests : [{ name: file, status: missing ? 'blocked' : 'failed', ...(missing ? { reason: `missing package ${missing}` } : {}) }];
    results.push({ file, runner, durationMs: Date.now() - started, exitCode: run.status, blockedBy: missing ? `missing package ${missing}` : null, tests: list });
    log(file, list);
  }
}

const stamp = new Date().toISOString();
const record = { executedAt: stamp, environment: env, node: process.version, commit: spawnSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: root, encoding: 'utf8' }).stdout.trim() || null, results };
mkdirSync(join(root, 'qa/results'), { recursive: true });
const name = `${stamp.replace(/[:.]/g, '-')}-${env}${runner === 'node:test' ? '' : '-' + runner.replace(/[^a-z0-9]+/gi, '-')}.json`;
writeFileSync(join(root, 'qa/results', name), JSON.stringify(record, null, 2) + '\n');
console.log(`Saved qa/results/${name}`);
