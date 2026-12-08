#!/usr/bin/env node
// Checks qa/registry/features.json against the real code, so the registry never
// lists a feature, file, tab, endpoint or test that does not exist.
// No dependencies: `node qa/scripts/check-registry.mjs` (exit 1 on errors).
import { readFileSync, existsSync, readdirSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const registry = JSON.parse(read('qa/registry/features.json'));

const REQUIRED = ['id', 'name', 'description', 'roles', 'priority', 'routes', 'tabs', 'components', 'endpoints', 'dependencies', 'scenarios', 'tests', 'openBugs'];
const ROLES = new Set(['guest', 'student', 'teacher', 'admin']);
const PRIORITIES = new Set(['critical', 'high', 'medium', 'low']);

function walk(dir, out = []) {
  for (const name of readdirSync(join(root, dir))) {
    const rel = join(dir, name);
    if (statSync(join(root, rel)).isDirectory()) walk(rel, out);
    else if (/\.(m?js|cjs)$/.test(name)) out.push(rel);
  }
  return out;
}
const serverCode = walk('server').map(read).join('\n');
const dashboard = read('src/pages/Dashboard.jsx') + read('src/lib/navigation.js');
const appRoutes = read('src/App.jsx');

const errors = [];
const warnings = [];
const seen = new Set();

for (const f of registry.features) {
  const where = f.id || '(no id)';
  for (const key of REQUIRED) if (!(key in f)) errors.push(`${where}: missing field "${key}"`);
  if (seen.has(f.id)) errors.push(`${where}: duplicate id`);
  seen.add(f.id);
  for (const r of f.roles || []) if (!ROLES.has(r)) errors.push(`${where}: unknown role "${r}"`);
  if (!PRIORITIES.has(f.priority)) errors.push(`${where}: unknown priority "${f.priority}"`);

  for (const c of f.components || []) if (!existsSync(join(root, c))) errors.push(`${where}: component not found: ${c}`);

  for (const t of f.tabs || []) if (!dashboard.includes(`'${t}'`)) errors.push(`${where}: dashboard tab not found: ${t}`);

  for (const r of f.routes || []) {
    if (r === '*' ? !appRoutes.includes('path="*"') : !appRoutes.includes(`path="${r}"`)) errors.push(`${where}: app route not found: ${r}`);
  }

  for (const raw of f.endpoints || []) {
    const [method, path] = raw.replace(/\s*\(.*\)\s*$/, '').split(/\s+/);
    if (!/^(GET|POST|PUT|PATCH|DELETE)$/.test(method) || !path?.startsWith('/api/')) { errors.push(`${where}: bad endpoint "${raw}"`); continue; }
    const short = path.replace(/^\/api/, '');
    const literal = serverCode.includes(`'${path}'`) || serverCode.includes(`'${short}'`) || serverCode.includes(`\`${short}\``);
    if (literal) continue;
    // Routes registered in a loop (e.g. `/admin/${endpoint}`): the last static segment must be listed.
    const last = short.split('/').filter((s) => s && !s.startsWith(':')).pop();
    if (last && serverCode.includes(`'${last}'`)) warnings.push(`${where}: ${raw} is registered dynamically (matched "${last}")`);
    else errors.push(`${where}: endpoint not found in server/: ${raw}`);
  }

  for (const t of f.tests || []) {
    if (!existsSync(join(root, t.file))) { errors.push(`${where}: test file not found: ${t.file}`); continue; }
    if (t.match && !read(t.file).includes(t.match)) errors.push(`${where}: no test matching "${t.match}" in ${t.file}`);
  }
  if (!f.tests?.length) warnings.push(`${where}: no automated tests`);
}

const report = { checkedAt: new Date().toISOString(), features: registry.features.length, errors, warnings };
mkdirSync(join(root, 'qa/reports'), { recursive: true });
writeFileSync(join(root, 'qa/reports/registry-check.json'), JSON.stringify(report, null, 2) + '\n');
console.log(`Registry: ${registry.features.length} features, ${errors.length} errors, ${warnings.length} warnings`);
for (const e of errors) console.log('  ✗ ' + e);
for (const w of warnings) console.log('  ! ' + w);
process.exit(errors.length ? 1 : 0);
