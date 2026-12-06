// Arabic number–noun agreement for short UI counts (MFT-112).
// 0 → «0 يوم»، 1 → «يوم واحد»، 2 → «يومان»، 3–10 → «3 أيام»، 11+ → «11 يومًا».
export const AR_UNITS = {
  day: { one: 'يوم واحد', two: 'يومان', few: 'أيام', many: 'يومًا', base: 'يوم' },
  page: { one: 'صفحة واحدة', two: 'صفحتان', few: 'صفحات', many: 'صفحة', base: 'صفحة' },
  juz: { one: 'جزء واحد', two: 'جزءان', few: 'أجزاء', many: 'جزءًا', base: 'جزء' },
  fortress: { one: 'حصن واحد', two: 'حصنان', few: 'حصون', many: 'حصنًا', base: 'حصن' },
  attempt: { one: 'محاولة واحدة', two: 'محاولتان', few: 'محاولات', many: 'محاولة', base: 'محاولة' },
  level: { one: 'مستوى واحد', two: 'مستويان', few: 'مستويات', many: 'مستوى', base: 'مستوى' }
};

export function arCount(value, unit) {
  const n = Number(value) || 0;
  const forms = AR_UNITS[unit];
  const shown = n.toLocaleString('en-US');
  if (!forms) return shown;
  const abs = Math.abs(n) % 100;
  if (n === 1) return forms.one;
  if (n === 2) return forms.two;
  if (abs >= 3 && abs <= 10) return `${shown} ${forms.few}`;
  if (abs >= 11) return `${shown} ${forms.many}`;
  return `${shown} ${forms.base}`;
}
