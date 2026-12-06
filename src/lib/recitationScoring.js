// Recitation scoring mode, remembered on this device.
// 'words' (default): only words count — missing, wrong or extra words; harakat are ignored.
// 'strict': words and harakat (tashkeel / i'rab) both count.
const KEY = 'ma7fath_scoring_mode';
export const SCORING_MODES = ['words', 'strict'];

export function getScoringMode() {
  try { return localStorage.getItem(KEY) === 'strict' ? 'strict' : 'words'; } catch { return 'words'; }
}

export function setScoringMode(mode) {
  try { localStorage.setItem(KEY, mode === 'strict' ? 'strict' : 'words'); } catch { /* per-device convenience only */ }
}
