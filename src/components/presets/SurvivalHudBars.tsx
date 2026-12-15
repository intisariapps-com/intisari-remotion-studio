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

export interface SurvivalResourceBarItem {
  icon: string;
  label: string;
  valueText: string;
  fromPercent: number; // 0..100
  toPercent: number; // 0..100
  statusTag: string;
  color: string;
}

export interface SurvivalHudBarsProps {
  backgroundAssetPath?: string;
  dayBadge: string;
  title: string;
  items: SurvivalResourceBarItem[];
  fps: number;
}

export const SurvivalHudBars: React.FC<SurvivalHudBarsProps> = ({
  backgroundAssetPath,
  dayBadge,
  title,
  items,
  fps,
}) => {
  const frame = useCurrentFrame();

  const panelEnter = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 110, mass: 0.85 },
  });

  return (
    <AbsoluteFill style={{ backgroundColor: '#060a12', overflow: 'hidden' }}>
      {backgroundAssetPath ? (
        <Img
          src={staticFile(backgroundAssetPath)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: 0.24,
            filter: 'blur(3px)',
          }}
        />
      ) : null}

      <AbsoluteFill
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '80px 150px',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: 1480,
            padding: '54px 64px',
            borderRadius: 28,
            backgroundColor: 'rgba(10, 17, 30, 0.88)',
            border: '2px solid rgba(148, 163, 184, 0.28)',
            boxShadow: '0 30px 80px rgba(0, 0, 0, 0.72)',
            opacity: panelEnter,
            transform: `scale(${interpolate(panelEnter, [0, 1], [0.95, 1])})`,
          }}
        >
          {/* Header HUD */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 42,
              paddingBottom: 24,
              borderBottom: '1.5px solid rgba(148, 163, 184, 0.22)',
            }}
          >
            <div
              style={{
                fontFamily: oswaldFont,
                fontSize: 56,
                fontWeight: 700,
                color: '#f8fafc',
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
              }}
            >
              {title}
            </div>
            <div
              style={{
                padding: '10px 26px',
                borderRadius: 10,
                backgroundColor: '#f59e0b',
                color: '#0b0f19',
                fontFamily: oswaldFont,
                fontSize: 30,
                fontWeight: 700,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
              }}
            >
              {dayBadge}
            </div>
          </div>

          {/* Daftar Bar Sumber Daya */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 34 }}>
            {items.slice(0, 4).map((item, idx) => {
              const rowDelay = 8 + idx * 8;
              const rowEnter = spring({
                frame: Math.max(0, frame - rowDelay),
                fps,
                config: { damping: 14, stiffness: 120, mass: 0.75 },
              });

              const legacyPercent = Number((item as unknown as { percent?: unknown }).percent);
              const safeTo = Number.isFinite(item.toPercent)
                ? item.toPercent
                : Number.isFinite(legacyPercent)
                  ? legacyPercent
                  : 50;
              const safeFrom = Number.isFinite(item.fromPercent) ? item.fromPercent : 100;

              const barProgress = interpolate(
                frame,
                [rowDelay + 8, rowDelay + 54],
                [safeFrom, safeTo],
                {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                  easing: Easing.bezier(0.22, 1, 0.36, 1),
                }
              );

              return (
                <div
                  key={`${idx}-${item.label}`}
                  style={{
                    opacity: rowEnter,
                    transform: `translateX(${interpolate(rowEnter, [0, 1], [-24, 0])}px)`,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 12,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                      <span style={{ fontSize: 34 }}>{item.icon}</span>
                      <span
                        style={{
                          fontFamily: interFont,
                          fontSize: 28,
                          fontWeight: 700,
                          color: '#f1f5f9',
                          letterSpacing: '0.03em',
                        }}
                      >
                        {item.label}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                      <span
                        style={{
                          fontFamily: oswaldFont,
                          fontSize: 34,
                          fontWeight: 700,
                          color: '#ffffff',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {item.valueText}
                      </span>
                      <span
                        style={{
                          padding: '5px 14px',
                          borderRadius: 8,
                          backgroundColor: `${item.color}24`,
                          border: `1.5px solid ${item.color}`,
                          color: item.color,
                          fontFamily: interFont,
                          fontSize: 18,
                          fontWeight: 700,
                          letterSpacing: '0.08em',
                          textTransform: 'uppercase',
                        }}
                      >
                        {item.statusTag}
                      </span>
                    </div>
                  </div>

                  {/* Track Progress Bar */}
                  <div
                    style={{
                      width: '100%',
                      height: 22,
                      borderRadius: 999,
                      backgroundColor: 'rgba(255, 255, 255, 0.1)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${Math.max(2, Math.min(100, barProgress))}%`,
                        height: '100%',
                        borderRadius: 999,
                        backgroundColor: item.color,
                        boxShadow: `0 0 18px ${item.color}77`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
