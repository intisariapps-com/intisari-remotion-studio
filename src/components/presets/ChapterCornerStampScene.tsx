import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame } from 'remotion';
import { loadFont as loadOswald } from '@remotion/google-fonts/Oswald';
import { loadFont as loadInter } from '@remotion/google-fonts/Inter';
import type { SpannedMediaSlice } from '../../types/storyboard';
import { SpannedMediaImage } from '../storyboard/SpannedMediaImage';

const { fontFamily: oswaldFont } = loadOswald('normal', {
  weights: ['600', '700'],
  subsets: ['latin'],
});
const { fontFamily: interFont } = loadInter('normal', {
  weights: ['600', '700'],
  subsets: ['latin'],
});

export interface ChapterCornerStampSceneProps {
  assetPath: string;
  spannedMedia?: SpannedMediaSlice[];
  dayLabel: string;
  title: string;
  subtitle?: string;
  corner?: 'top-left' | 'bottom-left';
  accentColor?: string;
  fps: number;
  durationInFrames?: number;
}

/**
 * Preset Resmi #36 (`chapter-corner-stamp`):
 * Penanda hari/babak tipografi besar bebas kotak di sudut kiri-atas (atau kiri-bawah)
 * di atas ilustrasi 100% penuh layar — menjaga fokus tengah adegan tetap bersih.
 */
export const ChapterCornerStampScene: React.FC<ChapterCornerStampSceneProps> = ({
  assetPath,
  spannedMedia,
  dayLabel,
  title,
  subtitle,
  corner = 'top-left',
  accentColor = '#f59e0b',
  fps,
  durationInFrames = 150,
}) => {
  const frame = useCurrentFrame();
  const safeDur = Math.max(30, durationInFrames);

  const enter = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 125, mass: 0.8 },
  });
  const subEnter = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 16, stiffness: 120 },
  });
  const fadeOut = interpolate(frame, [safeDur - 12, safeDur], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const lineWidth = interpolate(enter, [0, 1], [0, 148]);
  const isBottom = corner === 'bottom-left';

  return (
    <AbsoluteFill style={{ backgroundColor: '#030712', overflow: 'hidden' }}>
      <SpannedMediaImage
        fallbackAssetPath={assetPath}
        spannedMedia={spannedMedia}
        totalFrames={durationInFrames}
        zoomFrom={1.0}
        zoomTo={1.06}
      />

      {/* Scrim pojok lokal tipis agar huruf tetap terbaca tajam di atas latar terang maupun gelap */}
      <AbsoluteFill
        style={{
          background: isBottom
            ? 'radial-gradient(circle at 14% 86%, rgba(2,6,23,0.68) 0%, rgba(2,6,23,0.22) 38%, transparent 64%)'
            : 'radial-gradient(circle at 14% 16%, rgba(2,6,23,0.68) 0%, rgba(2,6,23,0.22) 38%, transparent 64%)',
          pointerEvents: 'none',
        }}
      />

      <div
        style={{
          position: 'absolute',
          left: 56,
          ...(isBottom ? { bottom: 64 } : { top: 48 }),
          maxWidth: 760,
          opacity: enter * fadeOut,
          transform: `translate3d(0, ${interpolate(enter, [0, 1], [isBottom ? 20 : -20, 0])}px, 0)`,
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            fontFamily: oswaldFont,
            fontSize: 78,
            fontWeight: 700,
            color: '#f8fafc',
            letterSpacing: '0.04em',
            lineHeight: 0.96,
            textTransform: 'uppercase',
            textShadow: '0 6px 26px rgba(0, 0, 0, 0.82)',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {dayLabel}
        </div>

        <div
          style={{
            width: lineWidth,
            height: 4,
            borderRadius: 3,
            backgroundColor: accentColor,
            marginTop: 12,
            marginBottom: 12,
            boxShadow: `0 0 14px ${accentColor}aa`,
          }}
        />

        <div
          style={{
            opacity: subEnter,
            transform: `translateX(${interpolate(subEnter, [0, 1], [-14, 0])}px)`,
            fontFamily: oswaldFont,
            fontSize: 34,
            fontWeight: 600,
            color: accentColor,
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            textShadow: '0 3px 16px rgba(0, 0, 0, 0.85)',
          }}
        >
          {title}
        </div>

        {subtitle ? (
          <div
            style={{
              opacity: subEnter,
              marginTop: 6,
              fontFamily: interFont,
              fontSize: 20,
              fontWeight: 600,
              color: '#e2e8f0',
              textShadow: '0 2px 12px rgba(0, 0, 0, 0.85)',
            }}
          >
            {subtitle}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
