import React from 'react';
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame } from 'remotion';
import { loadFont as loadOswald } from '@remotion/google-fonts/Oswald';
import { loadFont as loadInter } from '@remotion/google-fonts/Inter';

const { fontFamily: oswaldFont } = loadOswald('normal', { weights: ['700'], subsets: ['latin'] });
const { fontFamily: interFont } = loadInter('normal', { weights: ['700', '800'], subsets: ['latin'] });

export interface ClockFlipCardProps {
  backgroundAssetPath: string;
  eyebrow?: string;
  fromTime?: [string, string]; // ['23', '59']
  toTime?: [string, string];   // ['00', '00']
  caption?: string;
  accentColor?: string;
  fps: number;
}

const FlipDigitCard: React.FC<{
  fromVal: string;
  toVal: string;
  flipFrame: number;
  frame: number;
  fps: number;
  accentColor: string;
}> = ({ fromVal, toVal, flipFrame, frame, fps, accentColor }) => {
  const progress = spring({
    frame: Math.max(0, frame - flipFrame),
    fps,
    config: { damping: 12, stiffness: 120, mass: 0.9 },
  });
  const isFlipped = progress >= 0.5;
  const displayVal = isFlipped ? toVal : fromVal;
  const rotateX = isFlipped
    ? interpolate(progress, [0.5, 1], [90, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
    : interpolate(progress, [0, 0.5], [0, -90], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <div style={{ perspective: 900, width: 290, height: 320, position: 'relative' }}>
      <div
        style={{
          width: '100%',
          height: '100%',
          borderRadius: 24,
          background: 'linear-gradient(180deg, #1e293b 0%, #0f172a 49%, #090e1a 51%, #162032 100%)',
          border: '2px solid rgba(255,255,255,0.14)',
          boxShadow: '0 26px 60px rgba(0,0,0,0.75)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transform: `rotateX(${rotateX}deg)`,
          transformStyle: 'preserve-3d',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <span
          style={{
            fontFamily: oswaldFont,
            fontSize: 210,
            color: '#f8fafc',
            lineHeight: 1,
            fontVariantNumeric: 'tabular-nums',
            textShadow: '0 8px 20px rgba(0,0,0,0.8)',
          }}
        >
          {displayVal}
        </span>
        {/* Garis engsel tengah split-flap */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: '50%',
            height: 5,
            marginTop: -2.5,
            backgroundColor: '#020617',
            boxShadow: `0 1px 0 ${accentColor}33`,
          }}
        />
      </div>
    </div>
  );
};

export const ClockFlipCard: React.FC<ClockFlipCardProps> = ({
  backgroundAssetPath,
  eyebrow = 'PERGANTIAN HARI',
  fromTime = ['23', '59'],
  toTime = ['00', '00'],
  caption = 'HARI NOL · TENGAH MALAM',
  accentColor = '#f59e0b',
  fps,
}) => {
  const frame = useCurrentFrame();
  const enter = spring({ frame, fps, config: { damping: 14, stiffness: 110, mass: 0.85 } });
  const colonOpacity = Math.floor(frame / 15) % 2 === 0 ? 1 : 0.25;

  return (
    <AbsoluteFill style={{ backgroundColor: '#030712', overflow: 'hidden' }}>
      <Img
        src={staticFile(backgroundAssetPath)}
        style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(8px) brightness(0.28)', transform: 'scale(1.06)' }}
      />
      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          gap: 34,
          opacity: enter,
          transform: `scale(${interpolate(enter, [0, 1], [0.92, 1])})`,
        }}
      >
        <div style={{ fontFamily: interFont, fontSize: 28, fontWeight: 800, color: accentColor, letterSpacing: '0.28em' }}>
          {eyebrow}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 36 }}>
          <FlipDigitCard fromVal={fromTime[0]} toVal={toTime[0]} flipFrame={45} frame={frame} fps={fps} accentColor={accentColor} />
          <div style={{ fontFamily: oswaldFont, fontSize: 160, color: accentColor, opacity: colonOpacity, lineHeight: 1 }}>:</div>
          <FlipDigitCard fromVal={fromTime[1]} toVal={toTime[1]} flipFrame={55} frame={frame} fps={fps} accentColor={accentColor} />
        </div>
        <div
          style={{
            fontFamily: oswaldFont,
            fontSize: 40,
            color: '#e2e8f0',
            letterSpacing: '0.12em',
            backgroundColor: 'rgba(15, 23, 42, 0.8)',
            border: `1.5px solid ${accentColor}66`,
            padding: '10px 30px',
            borderRadius: 12,
          }}
        >
          {caption}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
