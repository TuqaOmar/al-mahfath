import { timingSafeEqual } from 'node:crypto';
import { sendPush } from './pushNotifications.js';

// Daily review reminders sent as real push notifications, so they arrive with the app closed.
// The student's chosen time is stored server-side in reminderSchedules/{uid} (server-only, rules deny all);
// a scheduler (GitHub Actions every 30 minutes) calls POST /api/cron/review-reminders.

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
// A run that comes this long after the chosen time no longer sends: a late reminder reads as noise.
export const LATE_LIMIT_MINUTES = 120;

const FOCUS_TEXT = {
  five_fortresses: 'خطة الحصون الخمسة',
  near_review: 'المراجعة القريبة',
  old_review: 'المراجعة البعيدة',
  hadr_reading: 'ورد القراءة والتحضير'
};

export function parseReminderInput(body = {}) {
  const enabled = body.enabled === true;
  const time = typeof body.time === 'string' && TIME_RE.test(body.time) ? body.time : null;
  if (enabled && !time) throw Object.assign(new Error('وقت التذكير غير صالح'), { status: 400 });
  const focusArea = Object.hasOwn(FOCUS_TEXT, body.focusArea) ? body.focusArea : 'five_fortresses';
  return { enabled, time: time || '20:30', focusArea };
}

// Date and minute of day in Amman, whatever the server's own time zone.
export function ammanClock(now = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Amman', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(now).map(p => [p.type, p.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, minutes: Number(parts.hour) * 60 + Number(parts.minute) };
}

export function isDue(schedule, clock) {
  if (!schedule?.enabled || !TIME_RE.test(schedule.time || '')) return false;
  if (schedule.lastSentDate === clock.date) return false;
  const [h, m] = schedule.time.split(':').map(Number);
  const late = clock.minutes - (h * 60 + m);
  return late >= 0 && late <= LATE_LIMIT_MINUTES;
}

export function reminderMessage(schedule) {
  const focus = FOCUS_TEXT[schedule.focusArea] || FOCUS_TEXT.five_fortresses;
  return { title: 'حان موعد مراجعتك اليومية 📖', body: `${focus}: دقائق قليلة اليوم تثبّت حفظك.` };
}

export async function saveReminderSchedule(db, uid, body) {
  const settings = parseReminderInput(body);
  await db.doc(`reminderSchedules/${uid}`).set({ uid, ...settings, updatedAt: new Date().toISOString() }, { merge: true });
  return settings;
}

export async function sendDueReminders(db, { now = new Date(), push = sendPush } = {}) {
  const clock = ammanClock(now);
  const snapshot = await db.collection('reminderSchedules').where('enabled', '==', true).get();
  let sent = 0, due = 0;
  for (const doc of snapshot.docs) {
    const schedule = doc.data();
    if (!isDue(schedule, clock)) continue;
    due += 1;
    // Mark first so an overlapping run cannot send the same reminder twice.
    const claimed = await db.runTransaction(async tx => {
      const fresh = await tx.get(doc.ref);
      if (!isDue(fresh.data(), clock)) return false;
      tx.update(doc.ref, { lastSentDate: clock.date, lastSentAt: now.toISOString() });
      return true;
    });
    if (!claimed) continue;
    const { title, body } = reminderMessage(schedule);
    sent += await push(doc.id, { title, body, url: '/dashboard', tag: `review_reminder_${clock.date}` }) > 0 ? 1 : 0;
  }
  return { date: clock.date, checked: snapshot.size, due, sent };
}

export function cronAuthorized(header, secret = process.env.CRON_SECRET) {
  if (!secret) return false;
  const given = Buffer.from(String(header || ''));
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
