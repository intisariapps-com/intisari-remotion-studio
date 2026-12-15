import type { PresetDisplayMode } from '../types/storyboard';

export interface LayoutRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PresetDisplayModeLayout {
  mode: PresetDisplayMode;
  baseWidth: number;
  baseHeight: number;
  presetScale: number;
  mediaBox: LayoutRect;
  presetBox: LayoutRect;
}

const BASE_W = 1920;
const BASE_H = 1080;

/**
 * Menormalisasi nilai `displayMode` dari JSON episode agar selalu aman dan backward-compatible.
 */
export const normalizePresetDisplayMode = (raw?: unknown): PresetDisplayMode => {
  if (raw === 'split-left-media' || raw === 'floating-card' || raw === 'fullscreen') {
    return raw;
  }
  return 'fullscreen';
};

/**
 * Menghitung tata letak deterministik untuk mode non-blocking (`split-left-media` & `floating-card`)
 * agar ilustrasi adegan tetap terlihat tanpa overflow di kanvas 16:9 maupun 9:16.
 */
export const computeDisplayModeLayout = (
  rawMode: PresetDisplayMode | string | undefined,
  canvasWidth = BASE_W,
  canvasHeight = BASE_H
): PresetDisplayModeLayout => {
  const mode = normalizePresetDisplayMode(rawMode);
  const w = Math.max(1, Number.isFinite(canvasWidth) ? canvasWidth : BASE_W);
  const h = Math.max(1, Number.isFinite(canvasHeight) ? canvasHeight : BASE_H);
  const isPortrait = h > w;

  if (mode === 'fullscreen') {
    return {
      mode,
      baseWidth: BASE_W,
      baseHeight: BASE_H,
      presetScale: 1,
      mediaBox: { x: 0, y: 0, width: w, height: h },
      presetBox: { x: 0, y: 0, width: w, height: h },
    };
  }

  if (mode === 'split-left-media') {
    if (isPortrait) {
      const margin = Math.round(w * 0.037);
      const innerW = w - margin * 2;
      const presetScale = Number((innerW / BASE_W).toFixed(4));
      const presetH = Number((BASE_H * presetScale).toFixed(2));
      return {
        mode,
        baseWidth: BASE_W,
        baseHeight: BASE_H,
        presetScale,
        mediaBox: { x: margin, y: 80, width: innerW, height: Math.round(h * 0.43) },
        presetBox: { x: margin, y: 80 + Math.round(h * 0.43) + 32, width: innerW, height: presetH },
      };
    }

    const marginX = 44;
    const gap = 28;
    const presetScale = 0.5;
    const presetW = BASE_W * presetScale; // 960
    const presetH = BASE_H * presetScale; // 540
    const mediaW = Math.max(320, w - marginX * 2 - gap - presetW); // 844 pada 1920
    const mediaH = Math.round(h * 0.78); // 842 pada 1080
    const mediaY = Math.round((h - mediaH) / 2);
    const presetX = marginX + mediaW + gap;
    const presetY = Math.round((h - presetH) / 2);

    return {
      mode,
      baseWidth: BASE_W,
      baseHeight: BASE_H,
      presetScale,
      mediaBox: { x: marginX, y: mediaY, width: mediaW, height: mediaH },
      presetBox: { x: presetX, y: presetY, width: presetW, height: presetH },
    };
  }

  // floating-card (PiP di sudut kanan-bawah pada 16:9, atau bawah-tengah pada 9:16)
  if (isPortrait) {
    const presetScale = Number(((w * 0.86) / BASE_W).toFixed(4));
    const presetW = Number((BASE_W * presetScale).toFixed(2));
    const presetH = Number((BASE_H * presetScale).toFixed(2));
    return {
      mode,
      baseWidth: BASE_W,
      baseHeight: BASE_H,
      presetScale,
      mediaBox: { x: 0, y: 0, width: w, height: h },
      presetBox: {
        x: Number(((w - presetW) / 2).toFixed(2)),
        y: Number((h - presetH - 120).toFixed(2)),
        width: presetW,
        height: presetH,
      },
    };
  }

  const margin = 44;
  const presetScale = 0.45;
  const presetW = BASE_W * presetScale; // 864
  const presetH = BASE_H * presetScale; // 486
  return {
    mode,
    baseWidth: BASE_W,
    baseHeight: BASE_H,
    presetScale,
    mediaBox: { x: 0, y: 0, width: w, height: h },
    presetBox: {
      x: w - presetW - margin,
      y: h - presetH - margin,
      width: presetW,
      height: presetH,
    },
  };
};
