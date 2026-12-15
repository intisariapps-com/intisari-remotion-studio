import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

export interface AnimatedCardProps {
  title: string;
  subtitle: string;
  tag?: string;
}

export const AnimatedCard: React.FC<AnimatedCardProps> = ({
  title,
  subtitle,
  tag = 'REMOTION ENGINE',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // 1. Spring physics animation for scale-in effect
  const cardScale = spring({
    frame,
    fps,
    config: {
      damping: 12,
      stiffness: 100,
      mass: 0.8,
    },
  });

  // 2. Opacity interpolation (0 to 1 over first 20 frames)
  const cardOpacity = interpolate(frame, [0, 20], [0, 1], {
    extrapolateRight: 'clamp',
  });

  // 3. Subtle floating rotation (-3deg to 3deg oscillating slowly)
  const floatRotation = Math.sin((frame / fps) * 2) * 2;

  // 4. Staggered text entrance
  const textTranslateY = interpolate(frame, [10, 35], [40, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const textOpacity = interpolate(frame, [10, 30], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div
      style={{
        transform: `scale(${cardScale}) rotate(${floatRotation}deg)`,
        opacity: cardOpacity,
        background: 'rgba(255, 255, 255, 0.08)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        border: '1px solid rgba(255, 255, 255, 0.18)',
        borderRadius: 32,
        padding: '60px 80px',
        maxWidth: 960,
        boxShadow: '0 30px 60px rgba(0, 0, 0, 0.45), 0 0 40px rgba(56, 189, 248, 0.2)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
      }}
    >
      {/* Badge Pill */}
      <div
        style={{
          background: 'linear-gradient(90deg, #0ea5e9, #38bdf8)',
          color: '#ffffff',
          fontWeight: 800,
          fontSize: 18,
          letterSpacing: 3,
          padding: '8px 24px',
          borderRadius: 9999,
          marginBottom: 32,
          textTransform: 'uppercase',
          boxShadow: '0 4px 15px rgba(14, 165, 233, 0.4)',
        }}
      >
        {tag}
      </div>

      {/* Title */}
      <h1
        style={{
          fontSize: 68,
          fontWeight: 900,
          margin: '0 0 24px 0',
          color: '#ffffff',
          lineHeight: 1.15,
          fontFamily: 'system-ui, -apple-system, sans-serif',
          background: 'linear-gradient(135deg, #ffffff 40%, #94a3b8 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          transform: `translateY(${textTranslateY}px)`,
          opacity: textOpacity,
        }}
      >
        {title}
      </h1>

      {/* Subtitle */}
      <p
        style={{
          fontSize: 28,
          fontWeight: 400,
          color: '#cbd5e1',
          margin: 0,
          maxWidth: 720,
          lineHeight: 1.5,
          fontFamily: 'system-ui, -apple-system, sans-serif',
          transform: `translateY(${textTranslateY}px)`,
          opacity: textOpacity,
        }}
      >
        {subtitle}
      </p>
    </div>
  );
};

