import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame } from 'remotion';
import { loadFont as loadJetBrains } from '@remotion/google-fonts/JetBrainsMono';
import { loadFont as loadInter } from '@remotion/google-fonts/Inter';

const { fontFamily: monoFont } = loadJetBrains('normal', { weights: ['700'], subsets: ['latin'] });
const { fontFamily: interFont } = loadInter('normal', { weights: ['700', '800'], subsets: ['latin'] });

export interface ClockRadialArcProps {
  backgroundAssetPath: string;
  headerTag?: string;
  displayMode?: 'timer' | 'percent';
  startMinutes?: number;
  endMinutes?: number;
  fromPercent?: number;
  toPercent?: number;
  centerSubLabel?: string;
  footerLabel?: string;
  accentColor?: string;
  fps: number;
  durationInFrames: number;
}

const formatHhMmSs = (totalMinutes: number): string => {
  const totalSec = Math.max(0, Math.round(totalMinutes * 60));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

export const ClockRadialArc: React.FC<ClockRadialArcProps> = ({
  backgroundAssetPath,
  headerTag = 'DAY 01 // LAMPU DARURAT BATERAI',
  displayMode = 'timer',
  startMinutes = 360,
  endMinutes = 45,
  fromPercent = 100,
  toPercent = 18,
  centerSubLabel,
  footerLabel = 'SISA DAYA PENERANGAN',
  accentColor = '#38bdf8',
  fps,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const safeDuration = Math.max(1, durationInFrames);
  const enter = spring({ frame, fps, config: { damping: 14, stiffness: 110 } });

  const currentMin = interpolate(frame, [12, safeDuration - 16], [startMinutes, endMinutes], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  const currentPercent = interpolate(frame, [12, safeDuration - 16], [fromPercent, toPercent], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  const radius = 195;
  const circumference = 2 * Math.PI * radius;
  const fraction =
    displayMode === 'percent'
      ? Math.max(0, Math.min(1, currentPercent / 100))
      : Math.max(0, Math.min(1, currentMin / Math.max(1, startMinutes)));
  const dashOffset = circumference * (1 - fraction);
  const mainReading =
    displayMode === 'percent' ? `${Math.round(currentPercent)}%` : formatHhMmSs(currentMin);
  const subReading = centerSubLabel || `${Math.round(fraction * 100)}% REMAINING`;

  return (
    <AbsoluteFill style={{ backgroundColor: '#030712', overflow: 'hidden' }}>
      <Img
        src={staticFile(backgroundAssetPath)}
        style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(8px) brightness(0.25)', transform: 'scale(1.06)' }}
      />
      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          gap: 28,
          opacity: enter,
          transform: `scale(${interpolate(enter, [0, 1], [0.93, 1])})`,
        }}
      >
        <div style={{ fontFamily: monoFont, fontSize: 22, color: '#94a3b8', letterSpacing: '0.22em' }}>
          {headerTag}
        </div>

        <div style={{ position: 'relative', width: 460, height: 460, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width={460} height={460} style={{ position: 'absolute', transform: 'rotate(-90deg)' }}>
            <circle cx={230} cy={230} r={radius} fill="rgba(9,13,24,0.82)" stroke="rgba(255,255,255,0.1)" strokeWidth={14} />
            <circle
              cx={230}
              cy={230}
              r={radius}
              fill="none"
              stroke={accentColor}
              strokeWidth={14}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{ filter: `drop-shadow(0 0 14px ${accentColor})` }}
            />
          </svg>
          <div style={{ textAlign: 'center', zIndex: 2 }}>
            <div style={{ fontFamily: monoFont, fontSize: displayMode === 'percent' ? 92 : 64, color: '#ffffff', fontVariantNumeric: 'tabular-nums' }}>
              {mainReading}
            </div>
            <div style={{ fontFamily: interFont, fontSize: 20, fontWeight: 800, color: accentColor, letterSpacing: '0.16em', marginTop: 10 }}>
              {subReading}
            </div>
          </div>
        </div>

        <div style={{ fontFamily: interFont, fontSize: 26, fontWeight: 800, color: '#e2e8f0', letterSpacing: '0.16em' }}>
          {footerLabel}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
