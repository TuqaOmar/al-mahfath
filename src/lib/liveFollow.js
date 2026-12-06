// Live follow-along for page recitation (Tarteel-style): as the student recites, each
// expected word is marked correct, missed (skipped) or still pending. Pure functions —
// tested in tests/live-follow.test.js. The final score still comes from the server.

/** Quranic → plain spelling so speech-recognition text matches the mushaf text. */
export function normalizeWord(text) {
  return String(text || '')
    .normalize('NFC')
    .replace(/[ۖ-ۭ]/g, '')
    .replace(/ٱ/g, 'ا')
    .replace(/وٰ/g, 'ا')
    .replace(/ٰ/g, '')
    .replace(/[ً-ٟ]/g, '')
    .replace(/ء[اٱآ]/g, 'ا')
    .replace(/[إأآا]/g, 'ا')
    .replace(/[ؤئ]/g, 'ء')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[^ء-ي]/g, '');
}

function editDistance(a, b) {
  if (a === b) return 0;
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let previous = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const saved = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1));
      previous = saved;
    }
  }
  return row[b.length];
}

/** Similarity 0..1 between two normalized words (short words must match exactly). */
export function wordSimilarity(a, b) {
  if (!a || !b) return 0;
  if (a === b) return 1;
  if (Math.min(a.length, b.length) <= 2) return 0;
  return 1 - editDistance(a, b) / Math.max(a.length, b.length);
}

const MATCH = 0.75;
const LOOKAHEAD = 4;

/**
 * expectedWords: mushaf words of the page in order. spokenText: everything recognised so far.
 * Returns { states, position } where states[i] is 'correct' | 'missed' | 'pending' | 'mark' and
 * position is the index of the next word the student should say.
 */
export function followAlong(expectedWords, spokenText) {
  const normalized = expectedWords.map(normalizeWord);
  // Pause marks (ۖ ۗ ۛ …) are separate tokens in the mushaf text: they are not words to say.
  const states = normalized.map(word => (word ? 'pending' : 'mark'));
  const real = normalized.map((word, index) => (word ? index : -1)).filter(index => index !== -1);
  const expected = real.map(index => normalized[index]);
  const spoken = String(spokenText || '').split(/\s+/).map(normalizeWord).filter(Boolean);
  let position = 0; // index into `real`
  for (let s = 0; s < spoken.length && position < expected.length; s++) {
    const word = spoken[s];
    const joined = s + 1 < spoken.length ? word + spoken[s + 1] : null; // «يا أيها» → «ياايها»
    let found = -1, usedJoined = false;
    for (let k = 0; k <= LOOKAHEAD && position + k < expected.length; k++) {
      const target = expected[position + k];
      if (wordSimilarity(word, target) >= MATCH) { found = position + k; break; }
      if (joined && wordSimilarity(joined, target) >= MATCH) { found = position + k; usedJoined = true; break; }
    }
    if (found === -1) continue; // an extra or unclear word: wait on the current word
    for (let m = position; m < found; m++) states[real[m]] = 'missed';
    states[real[found]] = 'correct';
    position = found + 1;
    if (usedJoined) s++;
  }
  // `position` is reported in the caller's word indices (next word to say, or the end).
  return { states, position: position < real.length ? real[position] : expectedWords.length };
}
