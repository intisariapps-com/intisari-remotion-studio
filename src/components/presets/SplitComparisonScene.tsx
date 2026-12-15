import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame } from 'remotion';
import { loadFont as loadOswald } from '@remotion/google-fonts/Oswald';
import { loadFont as loadInter } from '@remotion/google-fonts/Inter';

const { fontFamily: oswaldFont } = loadOswald('normal', { weights: ['700'], subsets: ['latin'] });
const { fontFamily: interFont } = loadInter('normal', { weights: ['700', '800'], subsets: ['latin'] });

export interface ComparisonSide {
  assetPath: string;
  tag: string;
  headline: string;
  metric: string;
  accentColor: string;
}

export interface SplitComparisonSceneProps {
  left: ComparisonSide;
  right: ComparisonSide;
  centerBadge?: string;
  fps: number;
}

export const SplitComparisonScene: React.FC<SplitComparisonSceneProps> = ({
  left,
  right,
  centerBadge = 'VS',
  fps,
}) => {
  const frame = useCurrentFrame();

  const leftSlide = spring({ frame, fps, config: { damping: 14, stiffness: 110, mass: 0.9 } });
  const rightSlide = spring({ frame: Math.max(0, frame - 8), fps, config: { damping: 14, stiffness: 110, mass: 0.9 } });
  const vsPop = spring({ frame: Math.max(0, frame - 18), fps, config: { damping: 10, stiffness: 160, mass: 0.65 } });

  const dividerHeight = interpolate(frame, [6, 26], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  const renderHalf = (side: ComparisonSide, slide: number, dir: -1 | 1) => (
    <div
      style={{
        position: 'relative',
        flex: 1,
        height: '100%',
        overflow: 'hidden',
        opacity: slide,
        transform: `translateX(${interpolate(slide, [0, 1], [dir * 90, 0])}px)`,
      }}
    >
      <Img
        src={staticFile(side.assetPath)}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          filter: 'brightness(0.62)',
          transform: `scale(${interpolate(frame, [0, 165], [1.02, 1.1])})`,
        }}
      />
      <AbsoluteFill
        style={{
          background: 'linear-gradient(to top, rgba(3,7,18,0.92) 0%, rgba(3,7,18,0.2) 55%, rgba(3,7,18,0.65) 100%)',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '84px 56px 110px 56px',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            backgroundColor: side.accentColor,
            color: '#0b0f19',
            fontFamily: oswaldFont,
            fontSize: 32,
            letterSpacing: '0.08em',
            padding: '10px 28px',
            borderRadius: 10,
            textTransform: 'uppercase',
          }}
        >
          {side.tag}
        </div>
        <div>
          <div style={{ fontFamily: oswaldFont, fontSize: 104, color: side.accentColor, lineHeight: 1.0, fontVariantNumeric: 'tabular-nums' }}>
            {side.metric}
          </div>
          <div style={{ fontFamily: interFont, fontSize: 30, fontWeight: 800, color: '#ffffff', marginTop: 14 }}>
            {side.headline}
          </div>
        </div>
      </AbsoluteFill>
    </div>
  );

  return (
    <AbsoluteFill style={{ backgroundColor: '#030712', flexDirection: 'row' }}>
      {renderHalf(left, leftSlide, -1)}
      {renderHalf(right, rightSlide, 1)}

      {/* Garis Pemisah Tengah */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: `${(100 - dividerHeight) / 2}%`,
          width: 6,
          height: `${dividerHeight}%`,
          marginLeft: -3,
          backgroundColor: '#ffffff',
          boxShadow: '0 0 24px rgba(255,255,255,0.75)',
        }}
      />

      {/* Badge VS Tengah */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: 112,
          height: 112,
          marginLeft: -56,
          marginTop: -56,
          borderRadius: '50%',
          backgroundColor: '#0f172a',
          border: '5px solid #ffffff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: oswaldFont,
          fontSize: 46,
          color: '#facc15',
          boxShadow: '0 14px 40px rgba(0,0,0,0.85)',
          transform: `scale(${vsPop})`,
        }}
      >
        {centerBadge}
      </div>
    </AbsoluteFill>
  );
};
