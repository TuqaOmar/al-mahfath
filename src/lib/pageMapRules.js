// Pure map rules (no Firebase) so they can be unit-tested: tests/page-map.test.js
// Practice accuracy → map colour. One place to change the cut-offs.
// ≥85 ممتاز (أخضر) · 70–84 يحتاج مراجعة (أصفر) · أقل من 70 حرج (أحمر)
export const PRACTICE_THRESHOLDS = { excellent: 85, review: 70 };

export function practiceStatus(accuracy) {
  const value = Number(accuracy);
  if (!Number.isFinite(value)) return null;
  if (value >= PRACTICE_THRESHOLDS.excellent) return 'excellent';
  if (value >= PRACTICE_THRESHOLDS.review) return 'review';
  return 'critical';
}

const timeOf = value => { const t = Date.parse(value); return Number.isFinite(t) ? t : 0; };

/**
 * The colour shown on the map: the newer of the student's own declaration and her latest
 * full-page recitation. A page recited but never declared still shows its recitation result.
 */
export function mergePagePractice(page, progress) {
  const fullPageAccuracy = progress?.lastFullPageAccuracy;
  const recited = Number.isFinite(Number(fullPageAccuracy));
  const fromPractice = recited ? practiceStatus(fullPageAccuracy) : null;
  const declaredAt = page.status === 'unmemorized' ? 0 : timeOf(page.lastReviewedAt);
  const recitedAt = timeOf(progress?.lastFullPageAt);
  const usePractice = fromPractice && (page.status === 'unmemorized' || recitedAt >= declaredAt);
  return {
    ...page,
    declaredStatus: page.status,
    status: usePractice ? fromPractice : page.status,
    statusSource: usePractice ? 'recitation' : (page.status === 'unmemorized' ? 'none' : 'declared'),
    practice: progress ? {
      lastFullPageAccuracy: recited ? Number(fullPageAccuracy) : null,
      lastFullPageAt: progress.lastFullPageAt || null,
      lastAccuracy: progress.lastAccuracy ?? null,
      bestAccuracy: progress.bestAccuracy ?? null,
      totalAttempts: progress.totalAttempts ?? 0,
      lastRecitedAt: progress.lastRecitedAt || null,
      teacherReview: progress.teacherReview || null
    } : null
  };
}
