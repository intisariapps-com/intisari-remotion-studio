import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
} from 'remotion';
import { loadFont as loadOswald } from '@remotion/google-fonts/Oswald';
import { loadFont as loadInter } from '@remotion/google-fonts/Inter';

const { fontFamily: oswaldFont } = loadOswald('normal', {
  weights: ['600', '700'],
  subsets: ['latin'],
});
const { fontFamily: interFont } = loadInter('normal', {
  weights: ['500', '600', '700'],
  subsets: ['latin'],
});

export interface ChapterTitleCardProps {
  backgroundAssetPath?: string;
  chapterNumber: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  accentColor?: string;
  fps: number;
}

export const ChapterTitleCard: React.FC<ChapterTitleCardProps> = ({
  backgroundAssetPath,
  chapterNumber,
  eyebrow,
  title,
  subtitle,
  accentColor = '#f59e0b',
  fps,
}) => {
  const frame = useCurrentFrame();

  const eyebrowEnter = spring({
    frame: Math.max(0, frame - 4),
    fps,
    config: { damping: 14, stiffness: 120, mass: 0.8 },
  });

  const dividerScaleX = interpolate(frame, [10, 32], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  const titleEnter = spring({
    frame: Math.max(0, frame - 14),
    fps,
    config: { damping: 13, stiffness: 105, mass: 0.9 },
  });

  const subtitleEnter = spring({
    frame: Math.max(0, frame - 26),
    fps,
    config: { damping: 15, stiffness: 115, mass: 0.8 },
  });

  const bgZoom = interpolate(frame, [0, 150], [1.02, 1.1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ backgroundColor: '#050811', overflow: 'hidden' }}>
      {backgroundAssetPath ? (
        <Img
          src={staticFile(backgroundAssetPath)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: 0.28,
            transform: `scale(${bgZoom})`,
            filter: 'blur(3px) saturate(0.75)',
          }}
        />
      ) : null}

      {/* Radial vignette dramatis */}
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(10,15,28,0.45) 0%, rgba(4,7,15,0.92) 80%)',
        }}
      />

      {/* Watermark nomor babak raksasa di belakang */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: oswaldFont,
          fontSize: 520,
          fontWeight: 700,
          color: accentColor,
          opacity: interpolate(frame, [0, 28], [0, 0.08], { extrapolateRight: 'clamp' }),
          letterSpacing: '-0.04em',
          userSelect: 'none',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {chapterNumber}
      </div>

      {/* Konten Tengah */}
      <AbsoluteFill
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '0 140px',
          textAlign: 'center',
        }}
      >
        {/* Eyebrow Aksen */}
        <div
          style={{
            fontFamily: interFont,
            fontSize: 30,
            fontWeight: 700,
            letterSpacing: '0.28em',
            color: accentColor,
            textTransform: 'uppercase',
            opacity: eyebrowEnter,
            transform: `translateY(${interpolate(eyebrowEnter, [0, 1], [18, 0])}px)`,
          }}
        >
          {eyebrow}
        </div>

        {/* Garis Horizontal Membelah */}
        <div
          style={{
            width: 420,
            height: 4,
            borderRadius: 4,
            backgroundColor: accentColor,
            boxShadow: `0 0 24px ${accentColor}88`,
            marginTop: 22,
            marginBottom: 26,
            transform: `scaleX(${dividerScaleX})`,
          }}
        />

        {/* Judul Babak Condensed Raksasa */}
        <div
          style={{
            fontFamily: oswaldFont,
            fontSize: 124,
            fontWeight: 700,
            color: '#f8fafc',
            textTransform: 'uppercase',
            lineHeight: 1.02,
            letterSpacing: '0.03em',
            textShadow: '0 14px 40px rgba(0, 0, 0, 0.7)',
            opacity: titleEnter,
            transform: `scale(${interpolate(titleEnter, [0, 1], [0.92, 1])}) translateY(${interpolate(titleEnter, [0, 1], [24, 0])}px)`,
          }}
        >
          {title}
        </div>

        {/* Sub-Konteks Pill */}
        <div
          style={{
            marginTop: 34,
            padding: '12px 32px',
            borderRadius: 999,
            backgroundColor: 'rgba(15, 23, 42, 0.8)',
            border: `1.5px solid ${accentColor}66`,
            fontFamily: interFont,
            fontSize: 28,
            fontWeight: 600,
            color: '#e2e8f0',
            letterSpacing: '0.04em',
            fontVariantNumeric: 'tabular-nums',
            opacity: subtitleEnter,
            transform: `translateY(${interpolate(subtitleEnter, [0, 1], [16, 0])}px)`,
          }}
        >
          {subtitle}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
