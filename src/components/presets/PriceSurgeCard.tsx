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
  weights: ['500', '600', '700', '800'],
  subsets: ['latin'],
});

export interface PriceSurgeCardProps {
  backgroundAssetPath?: string;
  eyebrow: string;
  itemLabel: string;
  beforeValue: number;
  afterValue: number;
  currencyPrefix?: string;
  surgeBadge: string;
  caption: string;
  accentColor?: string;
  fps: number;
}

const formatIdNumber = (val: number): string => Math.round(val).toLocaleString('id-ID');

export const PriceSurgeCard: React.FC<PriceSurgeCardProps> = ({
  backgroundAssetPath,
  eyebrow,
  itemLabel,
  beforeValue,
  afterValue,
  currencyPrefix = 'Rp',
  surgeBadge,
  caption,
  accentColor = '#f43f5e',
  fps,
}) => {
  const frame = useCurrentFrame();

  const headerEnter = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 120, mass: 0.8 },
  });

  const beforeEnter = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 14, stiffness: 115, mass: 0.8 },
  });

  const arrowProgress = interpolate(frame, [20, 42], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  const afterCountProgress = interpolate(frame, [26, 76], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const animatedAfterVal = beforeValue + (afterValue - beforeValue) * afterCountProgress;

  const badgePop = spring({
    frame: Math.max(0, frame - 66),
    fps,
    config: { damping: 10, stiffness: 160, mass: 0.65 },
  });

  const strikeWidth = interpolate(frame, [40, 56], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ backgroundColor: '#070b14', overflow: 'hidden' }}>
      {backgroundAssetPath ? (
        <Img
          src={staticFile(backgroundAssetPath)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: 0.2,
            filter: 'blur(4px)',
          }}
        />
      ) : null}

      {/* Grid latar halus */}
      <AbsoluteFill
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
        }}
      />

      <AbsoluteFill
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '80px 100px',
        }}
      >
        {/* Header */}
        <div
          style={{
            textAlign: 'center',
            marginBottom: 48,
            opacity: headerEnter,
            transform: `translateY(${interpolate(headerEnter, [0, 1], [18, 0])}px)`,
          }}
        >
          <div
            style={{
              fontFamily: interFont,
              fontSize: 24,
              fontWeight: 700,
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
              color: '#f8fafc',
              textTransform: 'uppercase',
              letterSpacing: '0.03em',
              marginTop: 8,
            }}
          >
            {itemLabel}
          </div>
        </div>

        {/* Baris Perbandingan Sebelum -> Sesudah */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 44,
            width: '100%',
          }}
        >
          {/* Kartu SEBELUM */}
          <div
            style={{
              flex: '0 0 540px',
              padding: '44px 40px',
              borderRadius: 24,
              backgroundColor: 'rgba(15, 23, 42, 0.78)',
              border: '2px solid rgba(148, 163, 184, 0.25)',
              textAlign: 'center',
              opacity: beforeEnter,
              transform: `translateX(${interpolate(beforeEnter, [0, 1], [-40, 0])}px)`,
            }}
          >
            <div
              style={{
                fontFamily: interFont,
                fontSize: 22,
                fontWeight: 700,
                letterSpacing: '0.16em',
                color: '#94a3b8',
                textTransform: 'uppercase',
                marginBottom: 16,
              }}
            >
              HARGA NORMAL
            </div>
            <div style={{ position: 'relative', display: 'inline-block' }}>
              <span
                style={{
                  fontFamily: oswaldFont,
                  fontSize: 92,
                  fontWeight: 700,
                  color: '#cbd5e1',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {currencyPrefix}
                {formatIdNumber(beforeValue)}
              </span>
              {/* Garis coret merah animasi */}
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  top: '52%',
                  width: `${strikeWidth}%`,
                  height: 7,
                  borderRadius: 4,
                  backgroundColor: accentColor,
                  transform: 'rotate(-4deg)',
                }}
              />
            </div>
          </div>

          {/* Panah Tengah */}
          <div
            style={{
              fontSize: 64,
              fontWeight: 800,
              color: accentColor,
              opacity: arrowProgress,
              transform: `scale(${interpolate(arrowProgress, [0, 1], [0.6, 1])})`,
              textShadow: `0 0 28px ${accentColor}88`,
            }}
          >
            ➜
          </div>

          {/* Kartu LONJAKAN */}
          <div
            style={{
              position: 'relative',
              flex: '0 0 600px',
              padding: '48px 40px',
              borderRadius: 24,
              backgroundColor: 'rgba(30, 10, 18, 0.88)',
              border: `3px solid ${accentColor}`,
              boxShadow: `0 24px 60px ${accentColor}33`,
              textAlign: 'center',
              opacity: arrowProgress,
              transform: `scale(${interpolate(arrowProgress, [0, 1], [0.92, 1])})`,
            }}
          >
            {/* Badge Persentase Lonjakan */}
            <div
              style={{
                position: 'absolute',
                top: -26,
                right: 32,
                padding: '10px 26px',
                borderRadius: 12,
                backgroundColor: accentColor,
                color: '#ffffff',
                fontFamily: oswaldFont,
                fontSize: 34,
                fontWeight: 700,
                letterSpacing: '0.05em',
                fontVariantNumeric: 'tabular-nums',
                boxShadow: `0 12px 28px ${accentColor}66`,
                opacity: badgePop,
                transform: `scale(${interpolate(badgePop, [0, 1], [0.5, 1])}) rotate(3deg)`,
              }}
            >
              {surgeBadge}
            </div>

            <div
              style={{
                fontFamily: interFont,
                fontSize: 22,
                fontWeight: 700,
                letterSpacing: '0.16em',
                color: '#fda4af',
                textTransform: 'uppercase',
                marginBottom: 16,
              }}
            >
              SAAT KRISIS
            </div>
            <div
              style={{
                fontFamily: oswaldFont,
                fontSize: 108,
                fontWeight: 700,
                color: '#ffffff',
                fontVariantNumeric: 'tabular-nums',
                textShadow: `0 0 32px ${accentColor}55`,
              }}
            >
              {currencyPrefix}
              {formatIdNumber(animatedAfterVal)}
            </div>
          </div>
        </div>

        {/* Caption Bawah */}
        <div
          style={{
            marginTop: 48,
            fontFamily: interFont,
            fontSize: 30,
            fontWeight: 600,
            color: '#cbd5e1',
            textAlign: 'center',
            opacity: interpolate(frame, [45, 65], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            }),
          }}
        >
          {caption}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
