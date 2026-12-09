#!/usr/bin/env node
// Builds qa/dashboard/index.html: one self-contained page whose data is embedded from
// the registry, the bug register, qa/reports/health.json and every run in qa/results/.
// The page computes nothing on its own, so it can only show what came from real runs.
// Run health.mjs first. `node qa/scripts/build-dashboard.mjs`
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));
const registry = load('qa/registry/features.json');
const register = load('qa/bugs/bugs.json');
const health = load('qa/reports/health.json');
const runSchema = load('qa/schema/run.schema.json');
const dir = join(root, 'qa/results');
const runs = (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')) : [])
  .map((f) => ({ file: f, ...JSON.parse(readFileSync(join(dir, f), 'utf8')) }))
  .sort((a, b) => b.executedAt.localeCompare(a.executedAt));

// Test type from the test file (the runner that owns it).
const typeOf = (file) => {
  if (file === 'qa/scripts/run-checks.mjs') return 'build + npm-audit';
  if (file.startsWith('e2e/')) return 'playwright';
  if (file.includes('firebase-browser')) return 'firebase-emulator-browser';
  if (file.includes('firebase-emulator')) return 'firebase-emulator';
  return 'node:test';
};

const matchRef = (ref, runResults) => {
  const inFile = runResults.filter((o) => o.file === ref.file);
  if (!ref.match) return inFile;
  const named = inFile.filter((o) => o.name.includes(ref.match));
  return named.length ? named : inFile.filter((o) => o.name === ref.file);
};

const healthById = new Map(health.features.map((f) => [f.id, f]));
const features = registry.features.map((f) => {
  const h = healthById.get(f.id);
  // Per-run history for this feature: what its linked tests did in each run that touched them.
  const history = runs.map((run) => {
    const flat = run.results.flatMap((r) => r.tests.map((t) => ({ file: r.file, ...t })));
    const outs = f.tests.flatMap((ref) => matchRef(ref, flat));
    const c = (s) => outs.filter((o) => o.status === s).length;
    return outs.length ? { run: run.file, executedAt: run.executedAt, environment: run.environment, commit: run.commit, passed: c('passed'), failed: c('failed'), blocked: c('blocked'), skipped: c('skipped') } : null;
  }).filter(Boolean);
  return {
    ...f,
    health: h.health,
    risk: h.risk,
    lastExecuted: h.lastExecuted,
    counts: h.tests,
    testTypes: [...new Set(f.tests.map((t) => typeOf(t.file)))],
    environments: [...new Set(history.map((x) => x.environment))],
    tests: h.details.map((d) => ({ ...d, type: typeOf(d.file) })),
    history
  };
});

const data = {
  builtAt: new Date().toISOString(),
  summary: health.summary,
  features,
  bugs: register.bugs,
  runners: runSchema.properties.results.items.properties.runner.enum,
  runs: runs.map((r) => ({
    file: r.file, executedAt: r.executedAt, environment: r.environment, commit: r.commit, node: r.node,
    suites: r.results.map((s) => ({ file: s.file, runner: s.runner, durationMs: s.durationMs, blockedBy: s.blockedBy,
      passed: s.tests.filter((t) => t.status === 'passed').length, failed: s.tests.filter((t) => t.status === 'failed').length,
      blocked: s.tests.filter((t) => t.status === 'blocked').length, skipped: s.tests.filter((t) => t.status === 'skipped').length }))
  })),
  agents: []
};

const template = readFileSync(join(root, 'qa/dashboard/template.html'), 'utf8');
const json = JSON.stringify(data).replace(/</g, '\\u003c');
const marker = '<script id="qa-data" type="application/json">null</script>';
if (!template.includes(marker)) throw new Error('template is missing the qa-data marker');
writeFileSync(join(root, 'qa/dashboard/index.html'), template.replace(marker, `<script id="qa-data" type="application/json">${json}</script>`));
console.log(`Dashboard: ${features.length} features, ${register.bugs.length} bugs, ${runs.length} runs → qa/dashboard/index.html`);
