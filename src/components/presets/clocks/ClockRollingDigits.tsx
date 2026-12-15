import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame } from 'remotion';
import { loadFont as loadInter } from '@remotion/google-fonts/Inter';

const { fontFamily: interFont } = loadInter('normal', { weights: ['600', '700', '800'], subsets: ['latin'] });

export interface ClockRollingDigitsProps {
  backgroundAssetPath: string;
  eyebrow?: string;
  startHour?: number;
  startMinute?: number;
  endHour?: number;
  endMinute?: number;
  suffixLabel?: string;
  accentColor?: string;
  fps: number;
  durationInFrames: number;
}

const DIGIT_HEIGHT = 144;

const RollingDigitColumn: React.FC<{ value: number }> = ({ value }) => {
  const offsetY = -(value % 10) * DIGIT_HEIGHT;
  return (
    <div style={{ height: DIGIT_HEIGHT, width: 84, overflow: 'hidden', position: 'relative' }}>
      <div style={{ transform: `translateY(${offsetY}px)` }}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
          <div
            key={d}
            style={{
              height: DIGIT_HEIGHT,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: interFont,
              fontSize: 124,
              fontWeight: 800,
              color: '#ffffff',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {d}
          </div>
        ))}
      </div>
    </div>
  );
};

export const ClockRollingDigits: React.FC<ClockRollingDigitsProps> = ({
  backgroundAssetPath,
  eyebrow = 'WAKTU BERJALAN',
  startHour = 23,
  startMinute = 40,
  endHour = 23,
  endMinute = 59,
  suffixLabel = 'WIB · JAKARTA',
  accentColor = '#38bdf8',
  fps,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const safeDuration = Math.max(1, durationInFrames);
  const enter = spring({ frame, fps, config: { damping: 14, stiffness: 115 } });

  const startTotal = startHour * 60 + startMinute;
  const endTotal = endHour * 60 + endMinute;
  const currentTotal = interpolate(frame, [18, safeDuration - 22], [startTotal, endTotal], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  const hh = Math.floor(currentTotal / 60) % 24;
  const mm = Math.floor(currentTotal % 60);
  const fracMin = currentTotal - Math.floor(currentTotal);

  return (
    <AbsoluteFill style={{ backgroundColor: '#030712', overflow: 'hidden' }}>
      <Img
        src={staticFile(backgroundAssetPath)}
        style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(10px) brightness(0.32)', transform: 'scale(1.06)' }}
      />
      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          gap: 24,
          opacity: enter,
          transform: `scale(${interpolate(enter, [0, 1], [0.92, 1])})`,
        }}
      >
        <div style={{ fontFamily: interFont, fontSize: 24, fontWeight: 800, color: accentColor, letterSpacing: '0.28em' }}>
          {eyebrow}
        </div>

        {/* Frosted Glass Pill */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '26px 56px',
            borderRadius: 36,
            background: 'rgba(15, 23, 42, 0.72)',
            backdropFilter: 'blur(20px)',
            border: '2px solid rgba(255, 255, 255, 0.18)',
            boxShadow: '0 28px 70px rgba(0, 0, 0, 0.65)',
          }}
        >
          <RollingDigitColumn value={Math.floor(hh / 10)} />
          <RollingDigitColumn value={hh % 10} />
          <div style={{ fontFamily: interFont, fontSize: 112, fontWeight: 800, color: accentColor, padding: '0 8px', lineHeight: 1 }}>
            :
          </div>
          <RollingDigitColumn value={Math.floor(mm / 10)} />
          <RollingDigitColumn value={(mm % 10) + fracMin} />
        </div>

        <div style={{ fontFamily: interFont, fontSize: 24, fontWeight: 700, color: '#cbd5e1', letterSpacing: '0.18em' }}>
          {suffixLabel}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
