import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { AnimatedCard } from './components/AnimatedCard';

export type MainCompositionProps = {
  title: string;
  subtitle: string;
  tag?: string;
  [key: string]: unknown;
};

export const MainComposition: React.FC<MainCompositionProps> = ({
  title,
  subtitle,
  tag,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  // Background animated glowing orbs
  const orb1X = interpolate(frame, [0, 150], [width * 0.25, width * 0.35], {
    extrapolateRight: 'clamp',
  });
  const orb1Y = Math.sin((frame / fps) * 1.5) * 50 + height * 0.3;

  const orb2X = interpolate(frame, [0, 150], [width * 0.75, width * 0.65], {
    extrapolateRight: 'clamp',
  });
  const orb2Y = Math.cos((frame / fps) * 1.2) * 60 + height * 0.7;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#030712',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      {/* Ambient Glowing Orb 1 (Cyan) */}
      <div
        style={{
          position: 'absolute',
          left: orb1X,
          top: orb1Y,
          width: 500,
          height: 500,
          borderRadius: 9999,
          background: 'radial-gradient(circle, rgba(14, 165, 233, 0.35) 0%, rgba(14, 165, 233, 0) 70%)',
          filter: 'blur(80px)',
          pointerEvents: 'none',
          transform: 'translate(-50%, -50%)',
        }}
      />

      {/* Ambient Glowing Orb 2 (Indigo/Purple) */}
      <div
        style={{
          position: 'absolute',
          left: orb2X,
          top: orb2Y,
          width: 600,
          height: 600,
          borderRadius: 9999,
          background: 'radial-gradient(circle, rgba(99, 102, 241, 0.3) 0%, rgba(99, 102, 241, 0) 70%)',
          filter: 'blur(90px)',
          pointerEvents: 'none',
          transform: 'translate(-50%, -50%)',
        }}
      />

      {/* Main Animated Card */}
      <AnimatedCard title={title} subtitle={subtitle} tag={tag} />
    </AbsoluteFill>
  );
};
