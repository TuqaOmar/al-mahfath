import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

// BUG-001: using `import.meta.env` as a whole object makes Vite inline EVERY VITE_*
// variable (a Gemini key leaked that way). Only named reads like import.meta.env.MODE are allowed.
const files = (dir) => readdirSync(dir).flatMap((name) => {
  const path = join(dir, name);
  return statSync(path).isDirectory() ? files(path) : /\.(jsx?|tsx?|mjs)$/.test(name) ? [path] : [];
});

test('frontend never uses import.meta.env as a whole object', () => {
  const offenders = files('src').flatMap((file) => readFileSync(file, 'utf8').split('\n')
    .map((line, i) => ({ file, line: i + 1, text: line }))
    .filter(({ text }) => /import\.meta\.env(?![.\w])/.test(text) && !/^\s*(\/\/|\*)/.test(text)));
  assert.deepEqual(offenders, [], offenders.map((o) => `${o.file}:${o.line} ${o.text.trim()}`).join('\n'));
});

test('frontend reads no secret-looking VITE_ variables', () => {
  const secret = /import\.meta\.env\.(VITE_\w*(KEY|SECRET|TOKEN|PASSWORD)\w*)/i;
  const hits = files('src').flatMap((file) => (readFileSync(file, 'utf8').match(new RegExp(secret, 'gi')) || []).map((m) => `${file}: ${m}`));
  assert.deepEqual(hits, []);
});
