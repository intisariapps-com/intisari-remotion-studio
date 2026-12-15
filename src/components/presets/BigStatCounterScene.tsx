import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame } from 'remotion';
import { loadFont as loadOswald } from '@remotion/google-fonts/Oswald';
import { loadFont as loadInter } from '@remotion/google-fonts/Inter';

const { fontFamily: oswaldFont } = loadOswald('normal', { weights: ['700'], subsets: ['latin'] });
const { fontFamily: interFont } = loadInter('normal', { weights: ['700', '800'], subsets: ['latin'] });

export interface BigStatCounterSceneProps {
  backgroundAssetPath: string;
  eyebrow: string;
  fromValue: number;
  toValue: number;
  unit: string;
  maxValue: number;
  caption: string;
  accentColor?: string;
  fps: number;
  durationInFrames: number;
}

export const BigStatCounterScene: React.FC<BigStatCounterSceneProps> = ({
  backgroundAssetPath,
  eyebrow,
  fromValue,
  toValue,
  unit,
  maxValue,
  caption,
  accentColor = '#f43f5e',
  fps,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const safeDuration = Math.max(1, durationInFrames);

  const enter = spring({ frame, fps, config: { damping: 14, stiffness: 110, mass: 0.85 } });
  const currentVal = interpolate(frame, [16, safeDuration - 35], [fromValue, toValue], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  const barPercent = Math.max(0, Math.min(100, (currentVal / maxValue) * 100));

  return (
    <AbsoluteFill style={{ backgroundColor: '#030712', overflow: 'hidden' }}>
      <Img
        src={staticFile(backgroundAssetPath)}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          filter: 'blur(8px) brightness(0.26)',
          transform: 'scale(1.06)',
        }}
      />

      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', padding: 120 }}>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            width: 1100,
            background: 'rgba(9, 13, 24, 0.82)',
            border: `2px solid ${accentColor}66`,
            borderRadius: 28,
            padding: '64px 80px',
            boxShadow: `0 30px 90px rgba(0,0,0,0.8), 0 0 60px ${accentColor}22`,
            opacity: enter,
            transform: `scale(${interpolate(enter, [0, 1], [0.92, 1])})`,
          }}
        >
          <div
            style={{
              fontFamily: interFont,
              fontSize: 30,
              fontWeight: 800,
              color: accentColor,
              letterSpacing: '0.24em',
              textTransform: 'uppercase',
            }}
          >
            {eyebrow}
          </div>

          <div
            style={{
              fontFamily: oswaldFont,
              fontSize: 196,
              lineHeight: 1.0,
              color: '#ffffff',
              marginTop: 14,
              fontVariantNumeric: 'tabular-nums',
              textShadow: `0 0 42px ${accentColor}66, 0 8px 28px rgba(0,0,0,0.9)`,
            }}
          >
            {Math.round(currentVal)}
            <span style={{ fontSize: 88, color: accentColor, marginLeft: 18 }}>{unit}</span>
          </div>

          {/* Progress Bar Menyusut / Naik */}
          <div
            style={{
              width: '100%',
              height: 22,
              borderRadius: 12,
              backgroundColor: 'rgba(255,255,255,0.12)',
              overflow: 'hidden',
              marginTop: 34,
            }}
          >
            <div
              style={{
                width: `${barPercent}%`,
                height: '100%',
                borderRadius: 12,
                backgroundColor: accentColor,
                boxShadow: `0 0 24px ${accentColor}`,
              }}
            />
          </div>

          <div
            style={{
              fontFamily: interFont,
              fontSize: 30,
              fontWeight: 700,
              color: '#cbd5e1',
              marginTop: 28,
            }}
          >
            {caption}
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
