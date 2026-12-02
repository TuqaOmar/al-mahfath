// Local default avatar: the name's first letter on a colour picked from the name.
// Replaces api.dicebear.com, which gave everyone the same face and broke offline
// or where the site is blocked. Returns an SVG data URL, so it works in <img src>. (QA MFT-008)

const COLORS = ['#047857', '#0e7490', '#1d4ed8', '#7c3aed', '#b45309', '#be123c', '#0f766e', '#4338ca'];

export function defaultAvatar(name = '') {
  const clean = String(name || '').trim();
  const letter = (clean.match(/\p{L}/u) || ['؟'])[0].toUpperCase();
  let hash = 0;
  for (const ch of clean) hash = (hash * 31 + ch.codePointAt(0)) >>> 0;
  const color = COLORS[hash % COLORS.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="32" fill="${color}"/><text x="32" y="33" text-anchor="middle" dominant-baseline="central" font-family="system-ui, sans-serif" font-size="30" font-weight="700" fill="#ffffff">${letter.replace(/[<>&"]/g, '')}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const avatarSrc = (photoURL, name) => photoURL || defaultAvatar(name);
