/**
 * Intisari Remotion Preset SDK (`src/presets/sdk.tsx`).
 * Kontrak publik tunggal yang dapat di-import oleh preset kustom buatan Gemini Web / Claude Web
 * maupun developer lokal:
 *   import { PresetCanvas, SplitTiltedStage, SceneIcon, clamp, easeOut, FONT_DISPLAY, FONT_BODY, PALETTE } from '../../presets/sdk';
 */
import React from 'react';
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { SceneIcon } from '../components/common/SceneIcon';
import { SpannedMediaImage } from '../components/storyboard/SpannedMediaImage';
import type { SpannedMediaSlice, VisualSignature } from '../types/storyboard';
import {
  clamp,
  easeInOut,
  easeOut,
  parseFirstNumber,
  replaceFirstNumber,
} from '../utils/wave3PresetMath';
import {
  computeSplitTiltedGeometry,
  normalizeSdkBackdropMode,
  resolveSdkBackdropStyle,
  type SdkBackdropMode,
  type SplitTiltedMediaSide,
} from '../utils/sdkBackdropStyle';

export {
  SceneIcon,
  clamp,
  easeOut,
  easeInOut,
  parseFirstNumber,
  replaceFirstNumber,
  computeSplitTiltedGeometry,
  normalizeSdkBackdropMode,
  resolveSdkBackdropStyle,
};
export type { SceneIconProps } from '../components/common/SceneIcon';
export type { SdkBackdropMode, SplitTiltedMediaSide, VisualSignature };

export const FONT_DISPLAY = "'Oswald', 'Impact', 'Arial Narrow', sans-serif";
export const FONT_BODY = "'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif";

export const PALETTE = {
  bg: '#030712',
  bgElevated: '#0a0f1d',
  surface: 'rgba(15, 23, 42, 0.86)',
  border: 'rgba(148, 163, 184, 0.24)',
  textPrimary: '#f8fafc',
  textSecondary: '#cbd5e1',
  textMuted: '#94a3b8',
  accentBlue: '#38bdf8',
  accentAmber: '#f59e0b',
  accentRed: '#ef4444',
  accentGreen: '#22c55e',
} as const;

export interface PresetSceneBaseProps {
  backgroundAssetPath?: string;
  backdropMode?: SdkBackdropMode;
  accentColor?: string;
  fps?: number;
  durationInFrames?: number;
  revealFrames?: number[];
}

/**
 * Mengambil frame reveal Whisper untuk item ke-`idx` secara aman (tanpa crash bila `revealFrames` kosong).
 */
export const getRevealFrame = (
  revealFrames: number[] | undefined,
  idx: number,
  fallbackFrame: number,
): number => {
  if (Array.isArray(revealFrames) && typeof revealFrames[idx] === 'number' && Number.isFinite(revealFrames[idx])) {
    return Math.max(0, Math.round(revealFrames[idx]));
  }
  return Math.max(0, Math.round(fallbackFrame));
};

export interface PresetCanvasProps {
  background?: string;
  backgroundAssetPath?: string;
  backdropMode?: SdkBackdropMode;
  scrimOpacity?: number;
  designWidth?: number;
  designHeight?: number;
  style?: React.CSSProperties;
  className?: string;
  children?: React.ReactNode;
}

/**
 * Kanvas responsif DNA Intisari Remotion:
 * - Otomatis mendukung 16:9 (1920x1080) maupun 9:16 (1080x1920) dengan penskalaan proporsional.
 * - Mendukung `backdropMode`: `'transparent'` (ilustrasi 100% jernih), `'soft-scrim'` (redup ringan),
 *   dan `'dark-stage'` (kompatibel mundur untuk preset grafis penuh).
 */
export const PresetCanvas: React.FC<PresetCanvasProps> = ({
  background = PALETTE.bgElevated,
  backgroundAssetPath,
  backdropMode = 'dark-stage',
  scrimOpacity,
  designWidth = 1920,
  designHeight = 1080,
  style,
  className,
  children,
}) => {
  const { width, height } = useVideoConfig();
  const scale = Math.min(width / designWidth, height / designHeight);
  const offsetX = (width - designWidth * scale) / 2;
  const offsetY = (height - designHeight * scale) / 2;
  const resolved = resolveSdkBackdropStyle(backdropMode, scrimOpacity, background);

  return (
    <AbsoluteFill style={{ backgroundColor: resolved.containerBackground, overflow: 'hidden', fontFamily: FONT_BODY }}>
      {backgroundAssetPath ? (
        <AbsoluteFill>
          <Img
            src={staticFile(backgroundAssetPath)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              filter:
                resolved.imageBrightness === 1
                  ? undefined
                  : `brightness(${resolved.imageBrightness}) contrast(${resolved.imageContrast})`,
              transform: 'scale(1.03)',
            }}
          />
          {resolved.scrimGradient ? (
            <AbsoluteFill style={{ background: resolved.scrimGradient }} />
          ) : null}
        </AbsoluteFill>
      ) : null}

      <div
        className={className}
        style={{
          position: 'absolute',
          left: offsetX,
          top: offsetY,
          width: designWidth,
          height: designHeight,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          display: 'flex',
          flexDirection: 'column',
          boxSizing: 'border-box',
          ...style,
        }}
      >
        {children}
      </div>
    </AbsoluteFill>
  );
};

export type StageParticleMode = 'snow' | 'dust' | 'embers' | 'none';

export interface SplitTiltedStageProps {
  assetPath: string;
  spannedMedia?: SpannedMediaSlice[];
  mediaSide?: SplitTiltedMediaSide;
  visualSignature?: VisualSignature;
  cornerBadge?: string;
  accentColor?: string;
  particles?: StageParticleMode;
  durationInFrames?: number;
  fps?: number;
  children?: React.ReactNode;
}

const PARTICLE_SEEDS = Array.from({ length: 28 }, (_, i) => ({
  x: ((i * 73 + 17) % 100),
  y: ((i * 41 + 9) % 100),
  size: 2.5 + (i % 4) * 1.6,
  speed: 0.25 + (i % 5) * 0.14,
  opacity: 0.22 + (i % 4) * 0.14,
}));

/**
 * Panggung *Zero-Box* adaptif standar Intisari Remotion (`SplitTiltedStage`):
 * Mendukung 3 identitas visual orisinal lewat `visualSignature`:
 * - `'editorial-clean'`: bingkai tegak `0deg` hairline + corner brackets (dokumenter modern)
 * - `'fullbleed-scrim'`: ilustrasi 100% penuh layar + teks mengambang di atas gradien lokal asimetris
 * - `'tilted-storycard'`: kartu ilustrasi miring `±1.2deg` berbingkai putih + partikel
 */
export const SplitTiltedStage: React.FC<SplitTiltedStageProps> = ({
  assetPath,
  spannedMedia,
  mediaSide = 'right',
  visualSignature = 'tilted-storycard',
  cornerBadge,
  accentColor = PALETTE.accentBlue,
  particles = 'snow',
  durationInFrames = 150,
  fps = 30,
  children,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const geom = computeSplitTiltedGeometry(mediaSide, width, height, visualSignature);

  const cardSpring = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 110, mass: 0.85 },
  });
  const isFullbleed = geom.visualSignature === 'fullbleed-scrim';
  const isEditorial = geom.visualSignature === 'editorial-clean';
  const cardShiftX = isFullbleed
    ? 0
    : interpolate(cardSpring, [0, 1], [geom.mediaSide === 'right' ? 54 : -54, 0]);
  const cardOpacity = isFullbleed
    ? 1
    : interpolate(cardSpring, [0, 1], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  const particleColor =
    particles === 'embers' ? '#fb923c' : particles === 'dust' ? '#fde68a' : '#e2e8f0';
  const showParticles = !isFullbleed && particles !== 'none';

  const fullbleedScrimBg = geom.isPortrait
    ? 'linear-gradient(180deg, transparent 30%, rgba(3,7,18,0.78) 62%, rgba(3,7,18,0.92) 100%)'
    : geom.mediaSide === 'right'
      ? 'linear-gradient(90deg, rgba(3,7,18,0.90) 0%, rgba(3,7,18,0.72) 38%, rgba(3,7,18,0.18) 62%, transparent 82%)'
      : 'linear-gradient(270deg, rgba(3,7,18,0.90) 0%, rgba(3,7,18,0.72) 38%, rgba(3,7,18,0.18) 62%, transparent 82%)';

  return (
    <AbsoluteFill
      style={{
        background: isEditorial
          ? 'linear-gradient(145deg, #0b111e 0%, #070b14 55%, #04070e 100%)'
          : 'radial-gradient(circle at 26% 42%, #131d2f 0%, #0a101d 55%, #060a13 100%)',
        overflow: 'hidden',
        fontFamily: FONT_BODY,
      }}
    >
      {/* Tekstur latar subtil (hanya non-fullbleed) */}
      {!isFullbleed ? (
        <AbsoluteFill
          style={{
            backgroundImage: isEditorial
              ? 'linear-gradient(rgba(148,163,184,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.03) 1px, transparent 1px)'
              : 'repeating-linear-gradient(128deg, rgba(148,163,184,0.035) 0px, rgba(148,163,184,0.035) 2px, transparent 2px, transparent 58px)',
            backgroundSize: isEditorial ? '72px 72px' : undefined,
            pointerEvents: 'none',
          }}
        />
      ) : null}

      {/* Partikel atmosfer opsional */}
      {showParticles ? (
        <AbsoluteFill style={{ pointerEvents: 'none' }}>
          {PARTICLE_SEEDS.map((p, idx) => {
            const driftY = particles === 'embers' ? -frame * p.speed * 1.4 : frame * p.speed * 1.1;
            const driftX = Math.sin(frame * 0.03 + idx) * 14;
            const py = (((p.y * height) / 100 + driftY) % height + height) % height;
            const px = (((p.x * width) / 100 + driftX) % width + width) % width;
            return (
              <div
                key={idx}
                style={{
                  position: 'absolute',
                  left: px,
                  top: py,
                  width: p.size,
                  height: p.size,
                  borderRadius: '50%',
                  backgroundColor: particleColor,
                  opacity: p.opacity,
                  boxShadow: particles === 'embers' ? `0 0 8px ${particleColor}` : undefined,
                }}
              />
            );
          })}
        </AbsoluteFill>
      ) : null}

      {/* Kartu Ilustrasi (Full-Bleed, Editorial Tegak, atau Tilted Storycard) */}
      <div
        style={{
          position: 'absolute',
          left: geom.mediaBox.x,
          top: geom.mediaBox.y,
          width: geom.mediaBox.width,
          height: geom.mediaBox.height,
          transform: `translate3d(${cardShiftX}px, 0, 0) rotate(${geom.tiltDeg}deg)`,
          opacity: cardOpacity,
        }}
      >
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            borderRadius: isFullbleed ? 0 : isEditorial ? 10 : 18,
            overflow: 'hidden',
            border: isFullbleed
              ? 'none'
              : isEditorial
                ? '1.5px solid rgba(226, 232, 240, 0.28)'
                : '3.5px solid rgba(248, 250, 252, 0.94)',
            boxShadow: isFullbleed
              ? 'none'
              : isEditorial
                ? `0 24px 60px rgba(0, 0, 0, 0.65), 0 0 0 1px ${accentColor}33`
                : '0 26px 68px rgba(0, 0, 0, 0.65)',
            backgroundColor: '#030712',
          }}
        >
          <SpannedMediaImage
            fallbackAssetPath={assetPath}
            spannedMedia={spannedMedia}
            totalFrames={durationInFrames}
            zoomFrom={1.0}
            zoomTo={1.06}
          />
          {isFullbleed ? (
            <AbsoluteFill style={{ background: fullbleedScrimBg, pointerEvents: 'none' }} />
          ) : null}
        </div>

        {/* Corner brackets tipis khusus gaya editorial-clean */}
        {isEditorial ? (
          <>
            <div style={{ position: 'absolute', top: -4, left: -4, width: 28, height: 28, borderTop: `3px solid ${accentColor}`, borderLeft: `3px solid ${accentColor}`, pointerEvents: 'none' }} />
            <div style={{ position: 'absolute', bottom: -4, right: -4, width: 28, height: 28, borderBottom: `3px solid ${accentColor}`, borderRight: `3px solid ${accentColor}`, pointerEvents: 'none' }} />
          </>
        ) : null}

        {cornerBadge && !isFullbleed ? (
          <div
            style={{
              position: 'absolute',
              top: isEditorial ? 18 : -16,
              left: 22,
              backgroundColor: isEditorial ? 'rgba(3, 7, 18, 0.82)' : accentColor,
              color: isEditorial ? accentColor : '#030712',
              border: isEditorial ? `1px solid ${accentColor}88` : 'none',
              fontFamily: FONT_DISPLAY,
              fontSize: isEditorial ? 22 : 26,
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              padding: isEditorial ? '5px 16px' : '6px 18px',
              borderRadius: isEditorial ? 6 : 8,
              boxShadow: '0 10px 24px rgba(0, 0, 0, 0.45)',
            }}
          >
            {cornerBadge}
          </div>
        ) : null}
      </div>

      {/* Kolom Tipografi Zero-Box (selalu di atas media agar tajam di mode fullbleed-scrim) */}
      <div
        style={{
          position: 'absolute',
          left: geom.textBox.x,
          top: geom.textBox.y,
          width: geom.textBox.width,
          height: geom.textBox.height,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          boxSizing: 'border-box',
        }}
      >
        {cornerBadge && isFullbleed ? (
          <div
            style={{
              alignSelf: 'flex-start',
              marginBottom: 18,
              backgroundColor: `${accentColor}22`,
              border: `1px solid ${accentColor}99`,
              color: accentColor,
              fontFamily: FONT_DISPLAY,
              fontSize: 20,
              fontWeight: 700,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              padding: '4px 14px',
              borderRadius: 6,
            }}
          >
            {cornerBadge}
          </div>
        ) : null}
        {children}
      </div>
    </AbsoluteFill>
  );
};
