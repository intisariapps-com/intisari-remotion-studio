/**
 * Pure math & string interpolation utilities for Wave 3 presets
 * (`evidence-board-strings`, `milestone-ladder-climb`, `risk-gauge-needle`, `split-before-after-wipe`).
 * Disimpan di modul `.ts` terpisah agar dapat diuji langsung lewat Node TDD runner (`--experimental-strip-types`).
 */

export const clamp = (v: number, lo = 0, hi = 1): number => Math.min(hi, Math.max(lo, v));

export const easeOut = (t: number): number => {
  const c = clamp(t);
  return 1 - Math.pow(1 - c, 3);
};

export const easeInOut = (t: number): number => {
  const c = clamp(t);
  return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
};

/**
 * Mengekstrak angka pertama dalam string metrik (mendukung koma desimal, mis. `Rp 5,5 jt` -> 5.5).
 */
export const parseFirstNumber = (s: string): number => {
  const m = String(s ?? '').match(/\d+(?:[.,]\d+)?/);
  return m ? parseFloat(m[0].replace(',', '.')) : 0;
};

/**
 * Mengganti angka pertama dalam string metrik dengan nilai terbulat (mis. `replaceFirstNumber('Rp 5 jt', 8.6)` -> `'Rp 9 jt'`).
 */
export const replaceFirstNumber = (s: string, v: number): string => {
  return String(s ?? '').replace(/\d+(?:[.,]\d+)?/, String(Math.round(v)));
};
