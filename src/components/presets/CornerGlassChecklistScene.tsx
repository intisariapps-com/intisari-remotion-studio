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
  weights: ['500', '600', '700', '800'],
  subsets: ['latin'],
});

export type CornerChecklistItemStyle = 'check' | 'cross' | 'number';

export interface CornerGlassChecklistItem {
  text: string;
  style?: CornerChecklistItemStyle;
  badge?: string;
  triggerKeyword?: string;
  revealFrame?: number;
}

export interface CornerGlassChecklistSceneProps {
  assetPath: string;
  spannedMedia?: SpannedMediaSlice[];
  eyebrow?: string;
  title: string;
  corner?: 'top-left' | 'top-right';
  items: CornerGlassChecklistItem[];
  footerNote?: string;
  accentColor?: string;
  fps: number;
  durationInFrames?: number;
}

/**
 * Preset Resmi #35 (`corner-glass-checklist`):
 * Kartu frosted-glass ramping di pojok atas (di atas ilustrasi 100% layar penuh)
 * dengan dukungan centang hijau, coret merah (strikethrough), & langkah bernomor sinkron Whisper.
 */
export const CornerGlassChecklistScene: React.FC<CornerGlassChecklistSceneProps> = ({
  assetPath,
  spannedMedia,
  eyebrow,
  title,
  corner = 'top-left',
  items,
  footerNote,
  accentColor = '#38bdf8',
  fps,
  durationInFrames = 150,
}) => {
  const frame = useCurrentFrame();
  const safeItems = Array.isArray(items) ? items.slice(0, 5) : [];

  const cardEnter = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 120, mass: 0.85 },
  });
  const isRight = corner === 'top-right';

  return (
    <AbsoluteFill style={{ backgroundColor: '#030712', overflow: 'hidden', fontFamily: interFont }}>
      {/* Ilustrasi 100% penuh layar + slideshow lintas adegan */}
      <SpannedMediaImage
        fallbackAssetPath={assetPath}
        spannedMedia={spannedMedia}
        totalFrames={durationInFrames}
        zoomFrom={1.0}
        zoomTo={1.06}
      />

      {/* Vignette pojok tipis agar kartu kaca tetap tajam */}
      <AbsoluteFill
        style={{
          background: isRight
            ? 'radial-gradient(circle at 86% 18%, rgba(2,6,23,0.34) 0%, transparent 55%)'
            : 'radial-gradient(circle at 14% 18%, rgba(2,6,23,0.34) 0%, transparent 55%)',
          pointerEvents: 'none',
        }}
      />

      {/* Kartu Frosted Glass Pojok */}
      <div
        style={{
          position: 'absolute',
          top: 44,
          ...(isRight ? { right: 48 } : { left: 48 }),
          width: 530,
          maxWidth: '42%',
          backgroundColor: 'rgba(7, 12, 24, 0.84)',
          borderLeft: `5px solid ${accentColor}`,
          borderTop: '1px solid rgba(226, 232, 240, 0.16)',
          borderRight: '1px solid rgba(226, 232, 240, 0.14)',
          borderBottom: '1px solid rgba(226, 232, 240, 0.14)',
          borderRadius: 14,
          padding: '22px 26px',
          boxShadow: '0 20px 48px rgba(0, 0, 0, 0.58)',
          backdropFilter: 'blur(10px)',
          opacity: cardEnter,
          transform: `translate3d(${interpolate(cardEnter, [0, 1], [isRight ? 30 : -30, 0])}px, 0, 0)`,
        }}
      >
        {eyebrow ? (
          <div
            style={{
              fontFamily: interFont,
              fontSize: 15,
              fontWeight: 700,
              letterSpacing: '0.12em',
              color: accentColor,
              textTransform: 'uppercase',
              marginBottom: 4,
            }}
          >
            {eyebrow}
          </div>
        ) : null}

        <div
          style={{
            fontFamily: oswaldFont,
            fontSize: 32,
            fontWeight: 700,
            color: '#f8fafc',
            letterSpacing: '0.05em',
            textTransform: 'uppercase',
            lineHeight: 1.12,
            marginBottom: 16,
          }}
        >
          {title}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {safeItems.map((item, idx) => {
            const reveal =
              typeof item.revealFrame === 'number' ? item.revealFrame : 10 + idx * 14;
            const p = spring({
              frame: Math.max(0, frame - reveal),
              fps,
              config: { damping: 16, stiffness: 135 },
            });
            const mode: CornerChecklistItemStyle = item.style ?? 'check';
            const isCross = mode === 'cross';
            const isNum = mode === 'number';
            const markerBg = isCross ? '#ef4444' : isNum ? accentColor : '#22c55e';
            const strikeWidth = isCross ? `${Math.round(p * 100)}%` : '0%';

            return (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  opacity: p,
                  transform: `translateX(${interpolate(p, [0, 1], [-14, 0])}px)`,
                }}
              >
                <div
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: '50%',
                    backgroundColor: `${markerBg}26`,
                    border: `1.5px solid ${markerBg}`,
                    color: markerBg,
                    fontSize: 14,
                    fontWeight: 800,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {isCross ? '✕' : isNum ? String(idx + 1) : '✓'}
                </div>

                <div style={{ position: 'relative', flex: 1 }}>
                  <span
                    style={{
                      fontSize: 21,
                      fontWeight: 600,
                      color: isCross ? '#94a3b8' : '#f1f5f9',
                      lineHeight: 1.28,
                    }}
                  >
                    {item.text}
                  </span>
                  {isCross ? (
                    <div
                      style={{
                        position: 'absolute',
                        left: 0,
                        top: '52%',
                        width: strikeWidth,
                        height: 2.5,
                        backgroundColor: '#ef4444',
                      }}
                    />
                  ) : null}
                </div>

                {item.badge ? (
                  <span
                    style={{
                      fontSize: 13,
                      fontWeight: 700,
                      color: markerBg,
                      backgroundColor: `${markerBg}1c`,
                      border: `1px solid ${markerBg}55`,
                      borderRadius: 6,
                      padding: '2px 8px',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                    }}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>

        {footerNote ? (
          <div
            style={{
              marginTop: 14,
              paddingTop: 10,
              borderTop: '1px solid rgba(148, 163, 184, 0.22)',
              fontSize: 15,
              fontWeight: 600,
              color: '#cbd5e1',
            }}
          >
            {footerNote}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
