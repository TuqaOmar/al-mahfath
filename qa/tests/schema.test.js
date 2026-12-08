import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validate } from '../lib/schema.mjs';

const bugSchema = JSON.parse(readFileSync(new URL('../schema/bugs.schema.json', import.meta.url), 'utf8'));
const register = JSON.parse(readFileSync(new URL('../bugs/bugs.json', import.meta.url), 'utf8'));
const good = register.bugs[0];

test('QA schema: the real bug register is valid', () => {
  assert.deepEqual(validate(bugSchema, register), []);
});

test('QA schema: a missing required field is reported', () => {
  const { steps, ...bug } = good;
  const errors = validate(bugSchema, { ...register, bugs: [bug] });
  assert.ok(errors.some((e) => e.includes('missing "steps"')), errors.join('\n'));
});

test('QA schema: a value outside the enum is reported', () => {
  const errors = validate(bugSchema, { ...register, bugs: [{ ...good, severity: 'urgent' }] });
  assert.ok(errors.some((e) => e.includes('"urgent" not in')), errors.join('\n'));
});

test('QA schema: an unknown field is reported', () => {
  const errors = validate(bugSchema, { ...register, bugs: [{ ...good, colour: 'red' }] });
  assert.ok(errors.some((e) => e.includes('unknown field "colour"')), errors.join('\n'));
});

test('QA schema: a malformed id is reported', () => {
  const errors = validate(bugSchema, { ...register, bugs: [{ ...good, id: 'BUG-1' }] });
  assert.ok(errors.some((e) => e.includes('does not match')), errors.join('\n'));
});
