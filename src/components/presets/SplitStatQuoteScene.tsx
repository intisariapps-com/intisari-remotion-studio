import React from 'react';
import { interpolate, spring, useCurrentFrame } from 'remotion';
import { loadFont as loadOswald } from '@remotion/google-fonts/Oswald';
import { loadFont as loadInter } from '@remotion/google-fonts/Inter';
import type { SpannedMediaSlice, VisualSignature } from '../../types/storyboard';
import {
  PALETTE,
  SplitTiltedStage,
  type SplitTiltedMediaSide,
  type StageParticleMode,
} from '../../presets/sdk';

const { fontFamily: oswaldFont } = loadOswald('normal', {
  weights: ['600', '700'],
  subsets: ['latin'],
});
const { fontFamily: interFont } = loadInter('normal', {
  weights: ['500', '600', '700', '800'],
  subsets: ['latin'],
});

export interface SplitStatQuoteSceneProps {
  assetPath: string;
  spannedMedia?: SpannedMediaSlice[];
  eyebrow: string;
  bigStat: string;
  statSubtitle?: string;
  quoteText: string;
  attribution?: string;
  cornerBadge?: string;
  mediaSide?: SplitTiltedMediaSide;
  visualSignature?: VisualSignature;
  particles?: StageParticleMode;
  accentColor?: string;
  fps: number;
  durationInFrames?: number;
}

/**
 * Preset Resmi #34 (`split-stat-quote`):
 * Kombinasi DNA `split-quote` + `split-feed` + `big-stat-counter` di atas `SplitTiltedStage`.
 * Menampilkan ilustrasi dominan (~57%) berbingkai putih miring + corner badge di satu sisi,
 * dan hierarki tipografi Zero-Box (Eyebrow -> Big Stat -> Blockquote + Atribusi) di sisi lainnya.
 */
export const SplitStatQuoteScene: React.FC<SplitStatQuoteSceneProps> = ({
  assetPath,
  spannedMedia,
  eyebrow,
  bigStat,
  statSubtitle,
  quoteText,
  attribution,
  cornerBadge,
  mediaSide = 'right',
  visualSignature = 'tilted-storycard',
  particles = 'snow',
  accentColor = PALETTE.accentBlue,
  fps,
  durationInFrames = 150,
}) => {
  const frame = useCurrentFrame();

  const eyebrowEnter = spring({
    frame: Math.max(0, frame - 3),
    fps,
    config: { damping: 16, stiffness: 130 },
  });
  const statEnter = spring({
    frame: Math.max(0, frame - 10),
    fps,
    config: { damping: 13, stiffness: 125 },
  });
  const quoteEnter = spring({
    frame: Math.max(0, frame - 22),
    fps,
    config: { damping: 16, stiffness: 115 },
  });

  const dividerWidth = interpolate(eyebrowEnter, [0, 1], [0, 132]);
  const statScale = interpolate(statEnter, [0, 1], [0.88, 1]);
  const statFontSize = bigStat.length > 9 ? 76 : bigStat.length > 6 ? 94 : 114;

  return (
    <SplitTiltedStage
      assetPath={assetPath}
      spannedMedia={spannedMedia}
      mediaSide={mediaSide}
      visualSignature={visualSignature}
      cornerBadge={cornerBadge}
      accentColor={accentColor}
      particles={particles}
      durationInFrames={durationInFrames}
      fps={fps}
    >
      {/* 1. Eyebrow + Garis Aksen Pendek */}
      <div
        style={{
          opacity: eyebrowEnter,
          transform: `translateY(${interpolate(eyebrowEnter, [0, 1], [16, 0])}px)`,
        }}
      >
        <div
          style={{
            fontFamily: oswaldFont,
            fontSize: 42,
            fontWeight: 700,
            color: '#f8fafc',
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            lineHeight: 1.08,
          }}
        >
          {eyebrow}
        </div>
        <div
          style={{
            width: dividerWidth,
            height: 5,
            borderRadius: 4,
            backgroundColor: accentColor,
            marginTop: 14,
            boxShadow: `0 0 14px ${accentColor}88`,
          }}
        />
      </div>

      {/* 2. Angka / Metrik Raksasa + Sub-Label */}
      <div
        style={{
          marginTop: 28,
          opacity: statEnter,
          transform: `translateY(${interpolate(statEnter, [0, 1], [22, 0])}px) scale(${statScale})`,
          transformOrigin: 'left center',
        }}
      >
        <div
          style={{
            fontFamily: oswaldFont,
            fontSize: statFontSize,
            fontWeight: 700,
            color: accentColor,
            lineHeight: 0.96,
            letterSpacing: '0.02em',
            fontVariantNumeric: 'tabular-nums',
            textShadow: `0 8px 28px ${accentColor}44`,
          }}
        >
          {bigStat}
        </div>
        {statSubtitle ? (
          <div
            style={{
              marginTop: 12,
              fontFamily: interFont,
              fontSize: 28,
              fontWeight: 700,
              color: '#f1f5f9',
              lineHeight: 1.25,
            }}
          >
            {statSubtitle}
          </div>
        ) : null}
      </div>

      {/* 3. Blockquote Berbaris Aksen Vertikal Kiri + Atribusi */}
      <div
        style={{
          marginTop: 34,
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'stretch',
          gap: 18,
          opacity: quoteEnter,
          transform: `translateY(${interpolate(quoteEnter, [0, 1], [18, 0])}px)`,
        }}
      >
        <div
          style={{
            width: 5,
            borderRadius: 4,
            backgroundColor: accentColor,
            flexShrink: 0,
            transform: `scaleY(${quoteEnter})`,
            transformOrigin: 'top center',
          }}
        />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div
            style={{
              fontFamily: oswaldFont,
              fontSize: 52,
              lineHeight: 0.65,
              color: accentColor,
              marginBottom: -4,
            }}
          >
            “
          </div>
          <div
            style={{
              fontFamily: interFont,
              fontSize: 32,
              fontWeight: 700,
              fontStyle: 'italic',
              color: '#f8fafc',
              lineHeight: 1.32,
            }}
          >
            {quoteText}
          </div>
          {attribution ? (
            <div
              style={{
                fontFamily: interFont,
                fontSize: 22,
                fontWeight: 600,
                color: '#cbd5e1',
                marginTop: 4,
              }}
            >
              {attribution}
            </div>
          ) : null}
        </div>
      </div>
    </SplitTiltedStage>
  );
};
