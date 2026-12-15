import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame } from 'remotion';
import { loadFont as loadOswald } from '@remotion/google-fonts/Oswald';
import { loadFont as loadInter } from '@remotion/google-fonts/Inter';

const { fontFamily: oswaldFont } = loadOswald('normal', { weights: ['700'], subsets: ['latin'] });
const { fontFamily: interFont } = loadInter('normal', { weights: ['700', '800'], subsets: ['latin'] });

export interface ClockAnalogSweepProps {
  backgroundAssetPath: string;
  label?: string;
  subtitle?: string;
  hoursElapsed?: number;
  accentColor?: string;
  fps: number;
  durationInFrames: number;
}

export const ClockAnalogSweep: React.FC<ClockAnalogSweepProps> = ({
  backgroundAssetPath,
  label = '6 JAM BERLALU',
  subtitle = 'TIME-LAPSE · STASIUN BAWAH TANAH',
  hoursElapsed = 6,
  accentColor = '#facc15',
  fps,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const safeDuration = Math.max(1, durationInFrames);
  const enter = spring({ frame, fps, config: { damping: 14, stiffness: 105, mass: 0.9 } });

  const sweep = interpolate(frame, [10, safeDuration - 12], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.25, 0.8, 0.25, 1),
  });

  // 12 jam = 360 derajat -> 1 jam = 30 derajat; jarum menit berputar 360 deg per jam
  const hourAngle = sweep * hoursElapsed * 30;
  const minuteAngle = sweep * hoursElapsed * 360;
  const secondAngle = (frame / fps) * 360;

  return (
    <AbsoluteFill style={{ backgroundColor: '#030712', overflow: 'hidden' }}>
      <Img
        src={staticFile(backgroundAssetPath)}
        style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(9px) brightness(0.26)', transform: 'scale(1.06)' }}
      />
      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          gap: 32,
          opacity: enter,
          transform: `scale(${interpolate(enter, [0, 1], [0.9, 1])})`,
        }}
      >
        <div style={{ fontFamily: interFont, fontSize: 24, fontWeight: 800, color: accentColor, letterSpacing: '0.28em' }}>
          {subtitle}
        </div>

        <svg width={440} height={440} viewBox="0 0 440 440">
          {/* Dial Lingkaran Minimalis */}
          <circle cx={220} cy={220} r={200} fill="rgba(9, 13, 24, 0.85)" stroke="rgba(255,255,255,0.22)" strokeWidth={3} />
          <circle cx={220} cy={220} r={186} fill="none" stroke={`${accentColor}33`} strokeWidth={1.5} />

          {/* 60 Tick Marks */}
          {Array.from({ length: 60 }).map((_, idx) => {
            const isMajor = idx % 5 === 0;
            const angle = idx * 6;
            return (
              <line
                key={idx}
                x1={220}
                y1={isMajor ? 34 : 42}
                x2={220}
                y2={isMajor ? 58 : 52}
                stroke={isMajor ? '#f8fafc' : 'rgba(255,255,255,0.3)'}
                strokeWidth={isMajor ? 4 : 1.5}
                strokeLinecap="round"
                transform={`rotate(${angle} 220 220)`}
              />
            );
          })}

          {/* Jarum Jam */}
          <line
            x1={220}
            y1={238}
            x2={220}
            y2={118}
            stroke="#ffffff"
            strokeWidth={9}
            strokeLinecap="round"
            transform={`rotate(${hourAngle} 220 220)`}
          />
          {/* Jarum Menit */}
          <line
            x1={220}
            y1={244}
            x2={220}
            y2={74}
            stroke="#e2e8f0"
            strokeWidth={5}
            strokeLinecap="round"
            transform={`rotate(${minuteAngle} 220 220)`}
          />
          {/* Jarum Detik Fluid Sweep */}
          <line
            x1={220}
            y1={252}
            x2={220}
            y2={64}
            stroke={accentColor}
            strokeWidth={2.5}
            strokeLinecap="round"
            transform={`rotate(${secondAngle} 220 220)`}
          />
          <circle cx={220} cy={220} r={10} fill={accentColor} stroke="#030712" strokeWidth={3} />
        </svg>

        <div style={{ fontFamily: oswaldFont, fontSize: 54, color: '#ffffff', letterSpacing: '0.08em' }}>
          {label}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
