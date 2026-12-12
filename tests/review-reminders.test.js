import test from 'node:test';
import assert from 'node:assert/strict';
import { ammanClock, isDue, parseReminderInput, reminderMessage, cronAuthorized, LATE_LIMIT_MINUTES } from '../server/reviewReminders.js';

test('Amman clock is UTC+3 whatever the server zone', () => {
  assert.deepEqual(ammanClock(new Date('2026-12-12T17:30:00Z')), { date: '2026-12-12', minutes: 20 * 60 + 30 });
  // 22:00 UTC is already the next day in Amman.
  assert.deepEqual(ammanClock(new Date('2026-12-12T22:10:00Z')), { date: '2026-12-13', minutes: 70 });
});

test('a reminder is due once per day, from its time until the late limit', () => {
  const schedule = { enabled: true, time: '20:30', lastSentDate: '2026-12-11' };
  const at = minutes => ({ date: '2026-12-12', minutes });
  assert.equal(isDue(schedule, at(20 * 60 + 29)), false, 'before the time');
  assert.equal(isDue(schedule, at(20 * 60 + 30)), true, 'at the time');
  assert.equal(isDue(schedule, at(20 * 60 + 30 + LATE_LIMIT_MINUTES)), true, 'at the late limit');
  assert.equal(isDue(schedule, at(20 * 60 + 31 + LATE_LIMIT_MINUTES)), false, 'too late');
  assert.equal(isDue({ ...schedule, lastSentDate: '2026-12-12' }, at(21 * 60)), false, 'already sent today');
  assert.equal(isDue({ ...schedule, enabled: false }, at(21 * 60)), false, 'turned off');
  assert.equal(isDue({ ...schedule, time: '25:00' }, at(21 * 60)), false, 'bad time');
});

test('reminder input is validated and the message is Arabic', () => {
  assert.deepEqual(parseReminderInput({ enabled: true, time: '06:15', focusArea: 'near_review' }), { enabled: true, time: '06:15', focusArea: 'near_review' });
  assert.deepEqual(parseReminderInput({ enabled: false }), { enabled: false, time: '20:30', focusArea: 'five_fortresses' });
  assert.equal(parseReminderInput({ enabled: 'yes', time: '06:15' }).enabled, false);
  assert.equal(parseReminderInput({ enabled: true, time: '06:15', focusArea: '__proto__' }).focusArea, 'five_fortresses');
  assert.throws(() => parseReminderInput({ enabled: true, time: '6pm' }), /وقت التذكير/);
  assert.match(reminderMessage({ focusArea: 'old_review' }).body, /المراجعة البعيدة/);
});

test('the scheduler endpoint accepts only the exact secret', () => {
  assert.equal(cronAuthorized('Bearer s3cret-value', 's3cret-value'), true);
  assert.equal(cronAuthorized('Bearer wrong-value', 's3cret-value'), false);
  assert.equal(cronAuthorized(undefined, 's3cret-value'), false);
  assert.equal(cronAuthorized('Bearer ', ''), false, 'no secret configured');
});
