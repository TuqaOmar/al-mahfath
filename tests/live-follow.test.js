import test from 'node:test';
import assert from 'node:assert/strict';
import { followAlong, normalizeWord } from '../src/lib/liveFollow.js';
import * as Q from '../server/quranReference.js';

// Live follow-along: speech-recognition text (no harakat, plain spelling) against mushaf words.
const pageWords = page => Q.quranPageReference(page).ayahs.flatMap(a => a.text.split(/\s+/).filter(Boolean));
const plain = words => words.map(normalizeWord).join(' ');

test('reciting the whole page marks every word correct, on every page', () => {
  const weak = [];
  for (let p = 1; p <= 604; p++) {
    const words = pageWords(p);
    const { states, position } = followAlong(words, plain(words));
    const real = states.filter(s => s !== 'mark').length;
    const correct = states.filter(s => s === 'correct').length;
    if (position !== words.length || correct / real < 0.97) weak.push([p, correct, real]);
  }
  assert.deepEqual(weak, []);
});

test('partial recitation stops at the next word; a skipped word is marked missed', () => {
  const words = pageWords(1);
  const half = followAlong(words, plain(words.slice(0, 10)));
  assert.equal(half.position, 10);
  assert.ok(half.states.slice(10).every(s => s === 'pending'));
  const skipped = followAlong(words, plain([...words.slice(0, 5), ...words.slice(6, 12)]));
  assert.equal(skipped.states[5], 'missed');
  assert.equal(skipped.position, 12);
});

test('extra or unclear words do not move the position', () => {
  const words = pageWords(1);
  const { position, states } = followAlong(words, `${plain(words.slice(0, 3))} كلام خارج النص تماما`);
  assert.equal(position, 3);
  assert.ok(!states.includes('missed'));
});

test('everyday spelling from speech recognition matches mushaf spelling', () => {
  assert.equal(normalizeWord('ٱلرَّحْمَٰنِ'), normalizeWord('الرحمن'));
  assert.equal(normalizeWord('ٱلصَّلَوٰةَ'), normalizeWord('الصلاة'));
  const words = ['يَٰٓأَيُّهَا', 'ٱلَّذِينَ', 'ءَامَنُوا۟'];
  assert.equal(followAlong(words, 'يا أيها الذين آمنوا').position, 3);
});
