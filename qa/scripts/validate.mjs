#!/usr/bin/env node
// Validates every QA data file against qa/schema/ and checks the links between them:
// feature ↔ bug references, duplicate ids and duplicate bug fingerprints.
// `node qa/scripts/validate.mjs` (exit 1 on errors).
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate } from '../lib/schema.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));
const errors = [];
const check = (schemaPath, dataPath, data = load(dataPath)) => {
  for (const e of validate(load(schemaPath), data)) errors.push(`${dataPath} ${e}`);
  return data;
};

const registry = check('qa/schema/features.schema.json', 'qa/registry/features.json');
const register = check('qa/schema/bugs.schema.json', 'qa/bugs/bugs.json');
const runsDir = join(root, 'qa/results');
const runFiles = existsSync(runsDir) ? readdirSync(runsDir).filter((f) => f.endsWith('.json')) : [];
for (const f of runFiles) check('qa/schema/run.schema.json', `qa/results/${f}`);

const featureIds = new Set(registry.features.map((f) => f.id));
const bugs = new Map();
const fingerprints = new Map();
for (const b of register.bugs) {
  if (bugs.has(b.id)) errors.push(`bugs: duplicate id ${b.id}`);
  bugs.set(b.id, b);
  if (b.status !== 'duplicate') {
    if (fingerprints.has(b.fingerprint)) errors.push(`bugs: ${b.id} duplicates ${fingerprints.get(b.fingerprint)} (same fingerprint "${b.fingerprint}")`);
    fingerprints.set(b.fingerprint, b.id);
  } else if (!b.duplicateOf || !register.bugs.some((x) => x.id === b.duplicateOf)) errors.push(`bugs: ${b.id} is a duplicate without a valid duplicateOf`);
  for (const f of b.features) if (!featureIds.has(f)) errors.push(`bugs: ${b.id} names unknown feature ${f}`);
}
const ACTIVE = new Set(['open', 'in-progress']);
for (const f of registry.features) {
  for (const id of f.openBugs) {
    const b = bugs.get(id);
    if (!b) errors.push(`features: ${f.id} lists unknown bug ${id}`);
    else if (!ACTIVE.has(b.status)) errors.push(`features: ${f.id} lists ${id}, which is ${b.status}`);
    else if (!b.features.includes(f.id)) errors.push(`features: ${f.id} lists ${id}, but the bug does not name ${f.id}`);
  }
  for (const b of register.bugs) if (ACTIVE.has(b.status) && b.features.includes(f.id) && !f.openBugs.includes(b.id)) errors.push(`features: ${f.id} is missing open bug ${b.id}`);
}

console.log(`Validated ${registry.features.length} features, ${register.bugs.length} bugs, ${runFiles.length} runs: ${errors.length} errors`);
for (const e of errors) console.log('  ✗ ' + e);
process.exit(errors.length ? 1 : 0);
