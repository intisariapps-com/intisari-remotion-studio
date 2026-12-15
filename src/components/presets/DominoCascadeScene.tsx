import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame } from 'remotion';
import { loadFont as loadOswald } from '@remotion/google-fonts/Oswald';
import { loadFont as loadInter } from '@remotion/google-fonts/Inter';

const { fontFamily: oswaldFont } = loadOswald('normal', {
  weights: ['600', '700'],
  subsets: ['latin'],
});
const { fontFamily: interFont } = loadInter('normal', {
  weights: ['500', '600', '700', '800'],
  subsets: ['latin'],
});

export interface DominoStepItem {
  label: string;
  metric: string;
  detail: string;
  triggerKeyword?: string;
  revealFrame?: number;
}

export interface DominoCascadeSceneProps {
  backgroundAssetPath?: string;
  eyebrow: string;
  title: string;
  steps: DominoStepItem[];
  bottomCallout?: string;
  accentColor?: string;
  fps: number;
  durationInFrames: number;
}

/**
 * Preset Galeri #21 (`domino-cascade`): Memvisualkan efek domino berantai di mana
 * blok keputusan kecil jatuh bergiliran dan memicu akumulasi dampak berikutnya.
 */
export const DominoCascadeScene: React.FC<DominoCascadeSceneProps> = ({
  backgroundAssetPath,
  eyebrow,
  title,
  steps,
  bottomCallout,
  accentColor = '#f59e0b',
  fps,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const safeSteps = steps.slice(0, 4);
  const safeDur = Math.max(60, durationInFrames);

  const headerEnter = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 120, mass: 0.8 },
  });
  const bgScale = interpolate(frame, [0, safeDur], [1.03, 1.1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const calloutFrame = Math.round(safeDur * 0.68);
  const calloutEnter = spring({
    frame: Math.max(0, frame - calloutFrame),
    fps,
    config: { damping: 14, stiffness: 120, mass: 0.8 },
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
            opacity: 0.22,
            transform: `scale(${bgScale})`,
            filter: 'blur(3px) saturate(0.75)',
          }}
        />
      ) : null}

      <AbsoluteFill
        style={{
          background:
            'radial-gradient(ellipse at 50% 45%, rgba(15, 23, 42, 0.55) 0%, rgba(3, 7, 18, 0.94) 80%)',
        }}
      />

      <AbsoluteFill
        style={{
          padding: '74px 96px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        {/* Header */}
        <div
          style={{
            opacity: headerEnter,
            transform: `translateY(${interpolate(headerEnter, [0, 1], [-18, 0])}px)`,
          }}
        >
          <div
            style={{
              fontFamily: interFont,
              fontSize: 22,
              fontWeight: 800,
              letterSpacing: '0.24em',
              color: accentColor,
              textTransform: 'uppercase',
            }}
          >
            {eyebrow}
          </div>
          <div
            style={{
              fontFamily: oswaldFont,
              fontSize: 64,
              fontWeight: 700,
              color: '#ffffff',
              textTransform: 'uppercase',
              letterSpacing: '0.02em',
              marginTop: 6,
            }}
          >
            {title}
          </div>
        </div>

        {/* Baris Blok Domino Berantai */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${Math.max(1, safeSteps.length)}, 1fr)`,
            gap: 28,
            alignItems: 'center',
            marginTop: 12,
          }}
        >
          {safeSteps.map((step, idx) => {
            const defaultTrigger = 14 + idx * 18;
            const triggerFrame =
              typeof step.revealFrame === 'number' ? step.revealFrame : defaultTrigger;
            const cardEnter = spring({
              frame: Math.max(0, frame - idx * 5),
              fps,
              config: { damping: 14, stiffness: 115, mass: 0.8 },
            });
            const tipProgress = spring({
              frame: Math.max(0, frame - triggerFrame),
              fps,
              config: { damping: 11, stiffness: 140, mass: 0.75 },
            });
            const tiltDeg = interpolate(tipProgress, [0, 1], [0, 6.5]);
            const borderGlow = interpolate(tipProgress, [0, 1], [0.22, 0.9]);
            const isActive = frame >= triggerFrame;

            return (
              <div
                key={`${idx}-${step.label}`}
                style={{
                  position: 'relative',
                  height: 410,
                  background: isActive
                    ? 'linear-gradient(165deg, rgba(15, 23, 42, 0.94) 0%, rgba(30, 41, 59, 0.88) 100%)'
                    : 'rgba(15, 23, 42, 0.72)',
                  border: `2px solid rgba(245, 158, 11, ${borderGlow})`,
                  borderRadius: 18,
                  padding: '28px 24px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  opacity: cardEnter,
                  transform: `translateY(${interpolate(cardEnter, [0, 1], [36, 0])}px) rotate(${tiltDeg}deg)`,
                  transformOrigin: 'bottom right',
                  boxShadow: isActive
                    ? `0 20px 44px rgba(0, 0, 0, 0.65), 0 0 28px ${accentColor}33`
                    : '0 14px 32px rgba(0, 0, 0, 0.45)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span
                    style={{
                      fontFamily: interFont,
                      fontSize: 18,
                      fontWeight: 800,
                      letterSpacing: '0.16em',
                      color: isActive ? accentColor : '#94a3b8',
                      textTransform: 'uppercase',
                    }}
                  >
                    #{idx + 1} · {step.label}
                  </span>
                  <span
                    style={{
                      width: 14,
                      height: 14,
                      borderRadius: '50%',
                      backgroundColor: isActive ? accentColor : '#475569',
                      boxShadow: isActive ? `0 0 14px ${accentColor}` : undefined,
                    }}
                  />
                </div>

                <div>
                  <div
                    style={{
                      fontFamily: oswaldFont,
                      fontSize: 52,
                      fontWeight: 700,
                      color: '#ffffff',
                      fontVariantNumeric: 'tabular-nums',
                      lineHeight: 1.08,
                    }}
                  >
                    {step.metric}
                  </div>
                  <div
                    style={{
                      height: 3,
                      width: '100%',
                      marginTop: 14,
                      marginBottom: 14,
                      backgroundColor: accentColor,
                      opacity: 0.75,
                      transform: `scaleX(${interpolate(tipProgress, [0, 1], [0.25, 1], { easing: Easing.bezier(0.22, 1, 0.36, 1) })})`,
                      transformOrigin: 'left center',
                    }}
                  />
                  <div
                    style={{
                      fontFamily: interFont,
                      fontSize: 22,
                      fontWeight: 500,
                      color: '#cbd5e1',
                      lineHeight: 1.38,
                    }}
                  >
                    {step.detail}
                  </div>
                </div>

                <div
                  style={{
                    fontFamily: interFont,
                    fontSize: 16,
                    fontWeight: 700,
                    color: isActive ? '#fde68a' : '#64748b',
                    letterSpacing: '0.1em',
                    textTransform: 'uppercase',
                  }}
                >
                  {idx < safeSteps.length - 1 ? 'MEMICU EFEK BERIKUTNYA →' : 'AKUMULASI TERKUNCI'}
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Status Pill */}
        {bottomCallout ? (
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <div
              style={{
                opacity: calloutEnter,
                transform: `translateY(${interpolate(calloutEnter, [0, 1], [16, 0])}px)`,
                backgroundColor: 'rgba(15, 23, 42, 0.92)',
                borderLeft: `6px solid ${accentColor}`,
                borderTop: '1px solid rgba(255,255,255,0.14)',
                borderRight: '1px solid rgba(255,255,255,0.14)',
                borderBottom: '1px solid rgba(255,255,255,0.14)',
                borderRadius: 10,
                padding: '14px 30px',
                fontFamily: interFont,
                fontSize: 26,
                fontWeight: 700,
                color: '#f8fafc',
                letterSpacing: '0.03em',
              }}
            >
              {bottomCallout}
            </div>
          </div>
        ) : (
          <div />
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
