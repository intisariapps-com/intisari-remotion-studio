import React from 'react';
import { interpolate, spring, useCurrentFrame } from 'remotion';
import { loadFont as loadOswald } from '@remotion/google-fonts/Oswald';
import { loadFont as loadInter } from '@remotion/google-fonts/Inter';
import type { SpannedMediaSlice, VisualSignature } from '../../types/storyboard';
import {
  clamp,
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

export interface SplitMetricBarItem {
  label: string;
  valueLabel: string;
  percent: number;
  color?: string;
  triggerKeyword?: string;
  revealFrame?: number;
}

export interface SplitMetricBarsSceneProps {
  assetPath: string;
  spannedMedia?: SpannedMediaSlice[];
  eyebrow: string;
  title: string;
  bars: SplitMetricBarItem[];
  bottomNote?: string;
  cornerBadge?: string;
  mediaSide?: SplitTiltedMediaSide;
  visualSignature?: VisualSignature;
  particles?: StageParticleMode;
  accentColor?: string;
  fps: number;
  durationInFrames?: number;
}

/**
 * Preset Resmi #37 (`split-metric-bars`):
 * Perbandingan 2-4 batang proporsional di atas `SplitTiltedStage` adaptif `visualSignature`
 * (`editorial-clean` | `fullbleed-scrim` | `tilted-storycard`) + Whisper Cue Sync.
 */
export const SplitMetricBarsScene: React.FC<SplitMetricBarsSceneProps> = ({
  assetPath,
  spannedMedia,
  eyebrow,
  title,
  bars,
  bottomNote,
  cornerBadge,
  mediaSide = 'right',
  visualSignature = 'editorial-clean',
  particles = 'none',
  accentColor = PALETTE.accentBlue,
  fps,
  durationInFrames = 150,
}) => {
  const frame = useCurrentFrame();
  const safeBars = Array.isArray(bars) ? bars.slice(0, 4) : [];

  const headerEnter = spring({
    frame: Math.max(0, frame - 2),
    fps,
    config: { damping: 16, stiffness: 125 },
  });
  const dividerW = interpolate(headerEnter, [0, 1], [0, 120]);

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
      {/* Header Zero-Box */}
      <div
        style={{
          opacity: headerEnter,
          transform: `translateY(${interpolate(headerEnter, [0, 1], [16, 0])}px)`,
        }}
      >
        <div
          style={{
            fontFamily: interFont,
            fontSize: 18,
            fontWeight: 700,
            letterSpacing: '0.14em',
            color: accentColor,
            textTransform: 'uppercase',
          }}
        >
          {eyebrow}
        </div>
        <div
          style={{
            marginTop: 8,
            fontFamily: oswaldFont,
            fontSize: 48,
            fontWeight: 700,
            color: '#f8fafc',
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
            lineHeight: 1.06,
          }}
        >
          {title}
        </div>
        <div
          style={{
            width: dividerW,
            height: 4,
            borderRadius: 3,
            backgroundColor: accentColor,
            marginTop: 14,
            boxShadow: `0 0 12px ${accentColor}88`,
          }}
        />
      </div>

      {/* Deretan 2-4 Batang Perbandingan Proporsional */}
      <div style={{ marginTop: 34, display: 'flex', flexDirection: 'column', gap: 26 }}>
        {safeBars.map((bar, idx) => {
          const reveal = typeof bar.revealFrame === 'number' ? bar.revealFrame : 12 + idx * 16;
          const p = spring({
            frame: Math.max(0, frame - reveal),
            fps,
            config: { damping: 15, stiffness: 105 },
          });
          const pct = clamp(Number(bar.percent) || 0, 2, 100);
          const barColor = bar.color || (idx === 0 ? accentColor : '#94a3b8');

          return (
            <div
              key={idx}
              style={{
                opacity: p,
                transform: `translateX(${interpolate(p, [0, 1], [-18, 0])}px)`,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  marginBottom: 8,
                  gap: 12,
                }}
              >
                <span
                  style={{
                    fontFamily: interFont,
                    fontSize: 24,
                    fontWeight: 700,
                    color: '#f1f5f9',
                  }}
                >
                  {bar.label}
                </span>
                <span
                  style={{
                    fontFamily: oswaldFont,
                    fontSize: 28,
                    fontWeight: 700,
                    color: barColor,
                    letterSpacing: '0.03em',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {bar.valueLabel}
                </span>
              </div>

              <div
                style={{
                  width: '100%',
                  height: 20,
                  borderRadius: 10,
                  backgroundColor: 'rgba(148, 163, 184, 0.16)',
                  border: '1px solid rgba(148, 163, 184, 0.2)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${pct * p}%`,
                    height: '100%',
                    borderRadius: 10,
                    background: `linear-gradient(90deg, ${barColor}cc 0%, ${barColor} 100%)`,
                    boxShadow: `0 0 18px ${barColor}55`,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {bottomNote ? (
        <div
          style={{
            marginTop: 28,
            paddingLeft: 14,
            borderLeft: `3px solid ${accentColor}`,
            fontFamily: interFont,
            fontSize: 20,
            fontWeight: 600,
            color: '#cbd5e1',
            lineHeight: 1.35,
            opacity: headerEnter,
          }}
        >
          {bottomNote}
        </div>
      ) : null}
    </SplitTiltedStage>
  );
};
