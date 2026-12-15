import React from 'react';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame } from 'remotion';
import { loadFont as loadOswald } from '@remotion/google-fonts/Oswald';
import { loadFont as loadInter } from '@remotion/google-fonts/Inter';
import type { HeroHookConfig } from '../../types/storyboard';

const { fontFamily: oswaldFont } = loadOswald('normal', {
  weights: ['600', '700'],
  subsets: ['latin'],
});
const { fontFamily: interFont } = loadInter('normal', {
  weights: ['700', '800'],
  subsets: ['latin'],
});

export interface HeroHookTitleProps {
  config: HeroHookConfig;
  fps: number;
}

export const HeroHookTitle: React.FC<HeroHookTitleProps> = ({ config, fps }) => {
  const frame = useCurrentFrame();
  if (config.style === 'none') return null;

  const totalFrames = Math.max(45, config.durationInFrames ?? 145);
  const accent = config.accentColor || '#38bdf8';

  const exitStart = Math.max(20, totalFrames - 14);
  const exitOpacity = interpolate(frame, [exitStart, totalFrames], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.4, 0, 1, 1),
  });
  const exitScale = interpolate(frame, [exitStart, totalFrames], [1, 0.96], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  if (config.style === 'minimal-badge') {
    const enter = spring({ frame, fps, config: { damping: 14, stiffness: 120, mass: 0.8 } });
    return (
      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          pointerEvents: 'none',
          opacity: enter * exitOpacity,
          transform: `scale(${exitScale})`,
        }}
      >
        <div
          style={{
            background: 'rgba(3, 7, 18, 0.78)',
            backdropFilter: 'blur(12px)',
            border: `2px solid ${accent}88`,
            borderRadius: 18,
            padding: '24px 44px',
            textAlign: 'center',
            boxShadow: '0 20px 50px rgba(0,0,0,0.7)',
          }}
        >
          <div style={{ fontFamily: interFont, fontSize: 28, fontWeight: 800, color: accent, letterSpacing: '0.24em' }}>
            {config.eyebrow}
          </div>
          <div style={{ fontFamily: oswaldFont, fontSize: 84, fontWeight: 700, color: '#ffffff', marginTop: 6 }}>
            {config.headline}
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  // Preset utama: 'cinematic-3tier' (sesuai referensi 3-tier tanpa kotak)
  const eyebrowOpacity = interpolate(frame, [0, 12], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const eyebrowTracking = interpolate(frame, [0, 16], [0.16, 0.28], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  const headlineSpring = spring({
    frame: Math.max(0, frame - 3),
    fps,
    config: { damping: 15, stiffness: 110, mass: 0.85 },
  });
  const headlineBlur = interpolate(frame, [3, 14], [8, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const subSpring = spring({
    frame: Math.max(0, frame - 9),
    fps,
    config: { damping: 15, stiffness: 115, mass: 0.8 },
  });

  const scrimOpacity = interpolate(frame, [0, 12], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        justifyContent: 'center',
        alignItems: 'center',
        pointerEvents: 'none',
        zIndex: 12,
        opacity: exitOpacity,
      }}
    >
      {/* Radial dark scrim halus tanpa kotak kaku */}
      <AbsoluteFill
        style={{
          opacity: scrimOpacity,
          background:
            'radial-gradient(ellipse 72% 48% at 50% 50%, rgba(3, 7, 18, 0.62) 0%, rgba(3, 7, 18, 0.25) 55%, rgba(3, 7, 18, 0) 100%)',
        }}
      />

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          padding: '0 80px',
          transform: `scale(${exitScale})`,
        }}
      >
        {/* Baris 1: Eyebrow / Kicker */}
        <div
          style={{
            fontFamily: interFont,
            fontSize: 36,
            fontWeight: 800,
            color: accent,
            letterSpacing: `${eyebrowTracking}em`,
            textTransform: 'uppercase',
            opacity: eyebrowOpacity,
            textShadow: '0 4px 18px rgba(0, 0, 0, 0.95)',
            marginBottom: 8,
          }}
        >
          {config.eyebrow}
        </div>

        {/* Baris 2: Hero Headline Condensed Besar */}
        <div
          style={{
            fontFamily: oswaldFont,
            fontSize: 132,
            fontWeight: 700,
            lineHeight: 0.98,
            letterSpacing: '0.02em',
            color: '#ffffff',
            textTransform: 'uppercase',
            opacity: headlineSpring,
            transform: `translateY(${interpolate(headlineSpring, [0, 1], [24, 0])}px) scale(${interpolate(headlineSpring, [0, 1], [0.93, 1])})`,
            filter: headlineBlur > 0.1 ? `blur(${headlineBlur}px)` : undefined,
            textShadow: '0 10px 34px rgba(0, 0, 0, 0.92), 0 3px 8px rgba(0, 0, 0, 0.96)',
          }}
        >
          {config.headline}
        </div>

        {/* Baris 3: Sub-Headline dengan Highlight Aksen */}
        <div
          style={{
            fontFamily: oswaldFont,
            fontSize: 78,
            fontWeight: 700,
            lineHeight: 1.08,
            letterSpacing: '0.03em',
            color: '#ffffff',
            textTransform: 'uppercase',
            marginTop: 10,
            opacity: subSpring,
            transform: `translateY(${interpolate(subSpring, [0, 1], [20, 0])}px)`,
            textShadow: '0 8px 26px rgba(0, 0, 0, 0.92), 0 2px 6px rgba(0, 0, 0, 0.96)',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          <span>{config.subPrefix}</span>
          <span
            style={{
              color: accent,
              textShadow: `0 0 24px ${accent}77, 0 6px 20px rgba(0, 0, 0, 0.95)`,
            }}
          >
            {config.subHighlight}
          </span>
          {config.subSuffix ? <span>{config.subSuffix}</span> : null}
        </div>
      </div>
    </AbsoluteFill>
  );
};
