#!/usr/bin/env node
// Build and dependency checks, recorded like any other run:
//   build     — `npm run build` succeeds, and the public bundle carries no secrets (BUG-001).
//   npm-audit — no high or critical advisories in production dependencies.
// Usage: node qa/scripts/run-checks.mjs [--env ci]
import { spawnSync } from 'node:child_process';
import { writeFileSync, mkdirSync, readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const args = process.argv.slice(2);
const envIdx = args.indexOf('--env');
const env = envIdx >= 0 ? args[envIdx + 1] : (process.env.QA_ENV || 'local');
const FILE = 'qa/scripts/run-checks.mjs';
const sh = (cmd, a) => spawnSync(cmd, a, { cwd: root, encoding: 'utf8', timeout: 20 * 60 * 1000, maxBuffer: 256 * 1024 * 1024 });
const tail = (r) => `${r.stdout || ''}\n${r.stderr || ''}`.trim().split('\n').slice(-3).join(' | ').slice(0, 300);

// --- build + bundle secrets
const buildTests = [];
let started = Date.now();
const build = sh('npm', ['run', 'build']);
if (build.status !== 0) {
  // Print the real error so the run log explains the failure.
  console.log('::group::vite build output (last 60 lines)');
  console.log(`${build.stdout || ''}\n${build.stderr || ''}`.trim().split('\n').slice(-60).join('\n'));
  console.log('::endgroup::');
}
const firstError = (r) => (`${r.stdout || ''}\n${r.stderr || ''}`.split('\n').find((l) => /error/i.test(l)) || '').trim().slice(0, 300);
buildTests.push({ name: 'vite build succeeds', status: build.status === 0 ? 'passed' : 'failed', ...(build.status ? { reason: firstError(build) || tail(build) } : {}) });
const dist = join(root, 'dist');
const files = (dir) => readdirSync(dir).flatMap((n) => statSync(join(dir, n)).isDirectory() ? files(join(dir, n)) : /\.(m?js|html|json|map)$/.test(n) ? [join(dir, n)] : []);
if (build.status === 0 && existsSync(dist)) {
  const text = files(dist).map((f) => readFileSync(f, 'utf8')).join('\n');
  const names = [...new Set(text.match(/VITE_[A-Z0-9_]*(KEY|SECRET|TOKEN|PASSWORD)[A-Z0-9_]*/g) || [])];
  buildTests.push({ name: 'bundle contains no secret-looking VITE_ variables', status: names.length ? 'failed' : 'passed', ...(names.length ? { reason: `found ${names.join(', ')}` } : {}) });
  // The Firebase web apiKey is public by design; any other Google API key is a leak.
  const firebaseKey = JSON.parse(readFileSync(join(root, 'firebase-applet-config.json'), 'utf8')).apiKey;
  const googleKeys = [...new Set(text.match(/AIza[0-9A-Za-z_-]{35}/g) || [])].filter((k) => k !== firebaseKey);
  const geminiKeys = [...new Set(text.match(/AQ\.[0-9A-Za-z_-]{30,}/g) || [])];
  const leaked = [...googleKeys, ...geminiKeys];
  buildTests.push({ name: 'bundle contains no API key other than the public Firebase web key', status: leaked.length ? 'failed' : 'passed', ...(leaked.length ? { reason: `found ${leaked.length} key(s) starting ${leaked.map((k) => k.slice(0, 6)).join(', ')}` } : {}) });
} else {
  buildTests.push({ name: 'bundle contains no secret-looking VITE_ variables', status: 'blocked', reason: 'build failed' });
  buildTests.push({ name: 'bundle contains no API key other than the public Firebase web key', status: 'blocked', reason: 'build failed' });
}
// --android: the Capacitor app compiles with its native plugins (needs the Android SDK, as on GitHub runners).
if (args.includes('--android')) {
  if (build.status !== 0) buildTests.push({ name: 'android debug build compiles', status: 'blocked', reason: 'web build failed' });
  else {
    const sync = sh('npx', ['cap', 'sync', 'android']);
    const gradle = sync.status === 0 ? spawnSync('bash', ['gradlew', 'assembleDebug', '--no-daemon', '-q'], { cwd: join(root, 'android'), encoding: 'utf8', timeout: 30 * 60 * 1000, maxBuffer: 256 * 1024 * 1024 }) : sync;
    if (gradle.status !== 0) {
      if (gradle.error) console.log(`android build could not start: ${gradle.error.message}`);
      console.log('::group::android build output (last 60 lines)');
      console.log(`${gradle.stdout || ''}\n${gradle.stderr || ''}`.trim().split('\n').slice(-60).join('\n'));
      console.log('::endgroup::');
    }
    buildTests.push({ name: 'android debug build compiles', status: gradle.status === 0 ? 'passed' : 'failed', ...(gradle.status ? { reason: (`${gradle.stdout || ''}\n${gradle.stderr || ''}`.split('\n').find((l) => /error|FAILURE|What went wrong/i.test(l)) || tail(gradle)).trim().slice(0, 300) } : {}) });
  }
}
const results = [{ file: FILE, runner: 'build', durationMs: Date.now() - started, exitCode: build.status, blockedBy: null, tests: buildTests }];

// --- npm audit (production dependencies)
started = Date.now();
const audit = sh('npm', ['audit', '--omit=dev', '--json']);
let auditTest;
try {
  const report = JSON.parse(audit.stdout);
  const v = report.metadata.vulnerabilities;
  const serious = (v.high || 0) + (v.critical || 0);
  // Name the packages so the bug can say what to upgrade.
  const worst = Object.values(report.vulnerabilities || {}).filter((x) => ['high', 'critical'].includes(x.severity))
    .map((x) => `${x.name} (${x.severity}${x.fixAvailable ? ', fix available' : ''})`);
  auditTest = { name: 'no high or critical advisories in production dependencies', status: serious ? 'failed' : 'passed',
    reason: `critical ${v.critical || 0}, high ${v.high || 0}, moderate ${v.moderate || 0}, low ${v.low || 0}${worst.length ? ': ' + worst.join(', ') : ''}`.slice(0, 600) };
} catch {
  auditTest = { name: 'no high or critical advisories in production dependencies', status: 'blocked', reason: tail(audit) || 'npm audit gave no JSON' };
}
results.push({ file: FILE, runner: 'npm-audit', durationMs: Date.now() - started, exitCode: audit.status, blockedBy: null, tests: [auditTest] });

for (const r of results) for (const t of r.tests) console.log(`${r.runner}: ${t.status} — ${t.name}${t.reason ? ` (${t.reason})` : ''}`);
const stamp = new Date().toISOString();
const record = { executedAt: stamp, environment: env, node: process.version, commit: sh('git', ['rev-parse', '--short', 'HEAD']).stdout.trim() || null, results };
mkdirSync(join(root, 'qa/results'), { recursive: true });
const name = `${stamp.replace(/[:.]/g, '-')}-${env}-checks.json`;
writeFileSync(join(root, 'qa/results', name), JSON.stringify(record, null, 2) + '\n');
console.log(`Saved qa/results/${name}`);
