import React, { useEffect, useMemo, useRef } from 'react';
import { followAlong } from '../lib/liveFollow';
import { tx } from '../context/LanguageContext';

const toArabicDigits = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);

/**
 * Tarteel-style live view of a whole page while the student recites: words appear as she
 * says them (green), skipped words turn red, the next word is underlined. With `hidden`
 * the rest of the page stays covered so it is a real test from memory.
 */
export const LiveFollowPage = ({ ayahs, transcript, hidden }) => {
  const words = useMemo(() => ayahs.flatMap(ayah => {
    const parts = String(ayah.text || '').split(/\s+/).filter(Boolean);
    return parts.map((text, index) => ({ text, ayah, last: index === parts.length - 1 }));
  }), [ayahs]);
  const { states, position } = useMemo(() => followAlong(words.map(w => w.text), transcript), [words, transcript]);
  const currentRef = useRef(null);
  useEffect(() => { currentRef.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }); }, [position]);

  const total = states.filter(s => s !== 'mark').length;
  const said = states.filter(s => s === 'correct').length;
  const missed = states.filter(s => s === 'missed').length;

  return (
    <div data-testid="live-follow" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <div role="status" aria-live="polite" data-testid="live-follow-progress" style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
        <span>{tx('كلمات صحيحة', 'Correct words')}: <strong style={{ color: '#059669' }}>{said}</strong> / {total}</span>
        <span>{tx('كلمات فائتة', 'Skipped words')}: <strong style={{ color: missed ? '#DC2626' : 'inherit' }}>{missed}</strong></span>
        <span>{tx('تابعي القراءة؛ الصفحة تتكشف كلمة كلمة', 'Keep reciting; the page reveals word by word')}</span>
      </div>
      <p dir="rtl" lang="ar" style={{ margin: 0, fontSize: '21px', fontFamily: 'var(--font-quran)', lineHeight: 2.3, fontWeight: 700, textAlign: 'justify', textAlignLast: 'center' }}>
        {words.map((word, index) => {
          const state = states[index];
          const isCurrent = index === position;
          // Hidden mode covers what has not been recited yet; pause marks follow the words around them.
          const shown = !hidden || state === 'correct' || state === 'missed' || (state === 'mark' && index < position);
          const color = state === 'correct' ? '#059669' : state === 'missed' ? '#DC2626' : 'var(--text-primary)';
          return (
            <React.Fragment key={index}>
              <span
                ref={isCurrent ? currentRef : undefined}
                data-state={state}
                style={{
                  color: shown ? color : 'transparent',
                  background: shown ? (state === 'missed' ? 'rgba(220,38,38,0.10)' : 'transparent') : 'var(--glass-border)',
                  borderRadius: '6px',
                  borderBottom: isCurrent ? '3px solid var(--primary)' : '3px solid transparent',
                  textDecoration: state === 'missed' ? 'underline wavy #DC2626' : 'none',
                  transition: 'color 0.2s ease, background 0.2s ease',
                  userSelect: shown ? 'text' : 'none'
                }}
              >
                {word.text}
              </span>
              {word.last && (!hidden || index < position) && (
                <span aria-hidden="true" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '24px', height: '24px', borderRadius: '50%', border: '1.5px solid var(--primary)', color: 'var(--primary)', fontSize: '12px', fontWeight: 800, margin: '0 4px', verticalAlign: 'middle' }}>
                  {toArabicDigits(word.ayah.numberInSurah)}
                </span>
              )}
              {' '}
            </React.Fragment>
          );
        })}
      </p>
    </div>
  );
};
