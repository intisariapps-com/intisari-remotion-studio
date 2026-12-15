import type { VisualSignature } from '../types/storyboard';

export type SdkBackdropMode = 'transparent' | 'soft-scrim' | 'dark-stage';
export type SplitTiltedMediaSide = 'left' | 'right';

export interface ResolvedSdkBackdropStyle {
  mode: SdkBackdropMode;
  containerBackground: string;
  imageBrightness: number;
  imageContrast: number;
  centerOpacity: number;
  edgeOpacity: number;
  scrimGradient: string | null;
}

export interface SplitTiltedBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SplitTiltedGeometry {
  mediaSide: SplitTiltedMediaSide;
  visualSignature: VisualSignature;
  isPortrait: boolean;
  tiltDeg: number;
  mediaBox: SplitTiltedBox;
  textBox: SplitTiltedBox;
}

const clampUnit = (v: number): number => Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));

export const normalizeSdkBackdropMode = (raw?: unknown): SdkBackdropMode => {
  if (raw === 'transparent' || raw === 'soft-scrim' || raw === 'dark-stage') {
    return raw;
  }
  return 'dark-stage';
};

/**
 * Menghitung parameter kecerahan gambar & scrim latar pada `PresetCanvas` secara deterministik
 * tanpa memaksa penggelapan bila mode `'transparent'` atau `scrimOpacity === 0`.
 */
export const resolveSdkBackdropStyle = (
  rawMode?: SdkBackdropMode | string,
  scrimOpacity?: number,
  fallbackBackground = '#0a0f1d'
): ResolvedSdkBackdropStyle => {
  const mode = normalizeSdkBackdropMode(rawMode);

  if (mode === 'transparent') {
    return {
      mode,
      containerBackground: 'transparent',
      imageBrightness: 1,
      imageContrast: 1.02,
      centerOpacity: 0,
      edgeOpacity: 0,
      scrimGradient: null,
    };
  }

  if (mode === 'soft-scrim') {
    const edgeOpacity = clampUnit(typeof scrimOpacity === 'number' ? scrimOpacity : 0.36);
    const centerOpacity = Number(Math.max(0, edgeOpacity - 0.22).toFixed(3));
    return {
      mode,
      containerBackground: fallbackBackground,
      imageBrightness: 0.86,
      imageContrast: 1.04,
      centerOpacity,
      edgeOpacity,
      scrimGradient:
        edgeOpacity <= 0
          ? null
          : `radial-gradient(circle at 50% 45%, rgba(3,7,18,${centerOpacity}) 0%, rgba(3,7,18,${edgeOpacity}) 100%)`,
    };
  }

  // dark-stage (kompatibel mundur, tetapi menghormati scrimOpacity === 0 tanpa Math.max(0.4, ...))
  const edgeOpacity = clampUnit(typeof scrimOpacity === 'number' ? scrimOpacity : 0.78);
  if (edgeOpacity <= 0) {
    return {
      mode,
      containerBackground: fallbackBackground,
      imageBrightness: 0.95,
      imageContrast: 1.03,
      centerOpacity: 0,
      edgeOpacity: 0,
      scrimGradient: null,
    };
  }

  const centerOpacity = Number(Math.max(0, edgeOpacity - 0.18).toFixed(3));
  const imageBrightness = Number((0.45 + (1 - edgeOpacity) * 0.45).toFixed(3));
  return {
    mode,
    containerBackground: fallbackBackground,
    imageBrightness,
    imageContrast: 1.08,
    centerOpacity,
    edgeOpacity,
    scrimGradient: `radial-gradient(circle at 50% 45%, rgba(3,7,18,${centerOpacity}) 0%, rgba(3,7,18,${edgeOpacity}) 100%)`,
  };
};

/**
 * Menghitung posisi & ukuran proporsional untuk panggung `SplitTiltedStage`
 * dengan 3 identitas visual orisinal:
 * - `'editorial-clean'`: bingkai tegak `0deg` hairline + corner brackets (dokumenter modern)
 * - `'fullbleed-scrim'`: ilustrasi 100% penuh layar + teks di atas gradien lokal asimetris
 * - `'tilted-storycard'`: kartu ilustrasi miring `±1.2deg` berbingkai putih + partikel
 */
export const computeSplitTiltedGeometry = (
  mediaSide: SplitTiltedMediaSide = 'right',
  canvasWidth = 1920,
  canvasHeight = 1080,
  visualSignature: VisualSignature = 'tilted-storycard'
): SplitTiltedGeometry => {
  const w = Math.max(1, Number.isFinite(canvasWidth) ? canvasWidth : 1920);
  const h = Math.max(1, Number.isFinite(canvasHeight) ? canvasHeight : 1080);
  const isPortrait = h > w;
  const side: SplitTiltedMediaSide = mediaSide === 'left' ? 'left' : 'right';
  const sig: VisualSignature =
    visualSignature === 'editorial-clean' ||
    visualSignature === 'fullbleed-scrim' ||
    visualSignature === 'tilted-storycard'
      ? visualSignature
      : 'tilted-storycard';
  const tiltDeg = sig === 'tilted-storycard' ? (side === 'right' ? 1.2 : -1.2) : 0;

  if (sig === 'fullbleed-scrim') {
    if (isPortrait) {
      const padX = Math.round(w * 0.06);
      return {
        mediaSide: side,
        visualSignature: sig,
        isPortrait: true,
        tiltDeg: 0,
        mediaBox: { x: 0, y: 0, width: w, height: h },
        textBox: { x: padX, y: Math.round(h * 0.52), width: w - padX * 2, height: Math.round(h * 0.40) },
      };
    }
    const textW = Math.round(w * 0.39);
    const textH = Math.round(h * 0.74);
    const textY = Math.round((h - textH) / 2);
    const textX = side === 'right' ? 76 : w - textW - 76;
    return {
      mediaSide: side,
      visualSignature: sig,
      isPortrait: false,
      tiltDeg: 0,
      mediaBox: { x: 0, y: 0, width: w, height: h },
      textBox: { x: textX, y: textY, width: textW, height: textH },
    };
  }

  if (isPortrait) {
    const padX = Math.round(w * 0.055);
    const innerW = w - padX * 2;
    const mediaH = Math.round(h * 0.42);
    const textH = Math.round(h * 0.40);
    return {
      mediaSide: side,
      visualSignature: sig,
      isPortrait: true,
      tiltDeg,
      mediaBox: { x: padX, y: 120, width: innerW, height: mediaH },
      textBox: { x: padX, y: 120 + mediaH + 56, width: innerW, height: textH },
    };
  }

  const marginX = 64;
  const gap = 56;
  const mediaW = Math.round(w * 0.565); // ~1085px pada 1920 (~56.5%)
  const mediaH = Math.round(h * 0.72); // ~778px pada 1080
  const mediaY = Math.round((h - mediaH) / 2);
  const textW = Math.max(320, w - marginX * 2 - gap - mediaW); // ~651px pada 1920
  const textH = Math.round(h * 0.72);
  const textY = Math.round((h - textH) / 2);

  if (side === 'right') {
    return {
      mediaSide: side,
      visualSignature: sig,
      isPortrait: false,
      tiltDeg,
      textBox: { x: marginX, y: textY, width: textW, height: textH },
      mediaBox: { x: marginX + textW + gap, y: mediaY, width: mediaW, height: mediaH },
    };
  }

  return {
    mediaSide: side,
    visualSignature: sig,
    isPortrait: false,
    tiltDeg,
    mediaBox: { x: marginX, y: mediaY, width: mediaW, height: mediaH },
    textBox: { x: marginX + mediaW + gap, y: textY, width: textW, height: textH },
  };
};
