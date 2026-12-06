import test from 'node:test';
import assert from 'node:assert/strict';
import { practiceStatus, mergePagePractice, PRACTICE_THRESHOLDS } from '../src/lib/pageMapRules.js';

// Quran map colours: the newer of the self-declaration and the last full-page recitation.
const page = (status, lastReviewedAt = null) => ({ pageNumber: 5, status, lastReviewedAt });

test('practice accuracy maps to excellent / review / critical', () => {
  assert.equal(practiceStatus(100), 'excellent');
  assert.equal(practiceStatus(PRACTICE_THRESHOLDS.excellent), 'excellent');
  assert.equal(practiceStatus(PRACTICE_THRESHOLDS.excellent - 1), 'review');
  assert.equal(practiceStatus(PRACTICE_THRESHOLDS.review), 'review');
  assert.equal(practiceStatus(PRACTICE_THRESHOLDS.review - 1), 'critical');
  assert.equal(practiceStatus(undefined), null);
});

test('a recited page that was never declared shows its recitation result', () => {
  const merged = mergePagePractice(page('unmemorized'), { lastFullPageAccuracy: 92, lastFullPageAt: '2026-12-06T10:00:00Z', totalAttempts: 1 });
  assert.equal(merged.status, 'excellent');
  assert.equal(merged.statusSource, 'recitation');
  assert.equal(merged.declaredStatus, 'unmemorized');
});

test('the newer of declaration and recitation wins', () => {
  const progress = { lastFullPageAccuracy: 40, lastFullPageAt: '2026-12-06T10:00:00Z' };
  assert.equal(mergePagePractice(page('excellent', '2026-12-05T10:00:00Z'), progress).status, 'critical');
  assert.equal(mergePagePractice(page('excellent', '2026-12-07T10:00:00Z'), progress).status, 'excellent');
  // Legacy declarations without a real date ("اليوم") count as older than any recitation.
  assert.equal(mergePagePractice(page('excellent', null), progress).status, 'critical');
});

test('ayah-only attempts and teacher reviews do not change the colour', () => {
  const merged = mergePagePractice(page('review', '2026-12-05T10:00:00Z'), { lastAccuracy: 100, totalAttempts: 2, teacherReview: { decision: 'approved' } });
  assert.equal(merged.status, 'review');
  assert.equal(merged.practice.teacherReview.decision, 'approved');
  assert.equal(merged.practice.lastFullPageAccuracy, null);
});
