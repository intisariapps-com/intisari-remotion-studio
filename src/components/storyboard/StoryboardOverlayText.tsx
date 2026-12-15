import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame } from 'remotion';
import type { ParsedOverlay } from '../../types/storyboard';
import { COLORS, TYPOGRAPHY } from '../../theme/designTokens';
import { SPRING_CONFIGS } from '../../utils/motionPresets';
import { OverlayTitleVariants } from './OverlayTitleVariants';

export interface StoryboardOverlayTextProps {
  overlay: ParsedOverlay;
  fps: number;
  sceneDurationInFrames: number;
}

export const StoryboardOverlayText: React.FC<StoryboardOverlayTextProps> = ({
  overlay,
  fps,
  sceneDurationInFrames,
}) => {
  const localFrame = useCurrentFrame();

  const maxVisibleFrames = overlay.durationSec
    ? Math.min(sceneDurationInFrames, Math.round(overlay.durationSec * fps))
    : sceneDurationInFrames;

  if (localFrame > maxVisibleFrames) {
    return null;
  }

  const fadeOutStart = Math.max(0, maxVisibleFrames - 8);
  const fadeOut =
    maxVisibleFrames > 12
      ? interpolate(localFrame, [fadeOutStart, maxVisibleFrames], [1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 1;

  if (overlay.variant && overlay.variant !== 'top-pill') {
    return (
      <OverlayTitleVariants
        overlay={overlay}
        localFrame={localFrame}
        fps={fps}
        fadeOut={fadeOut}
      />
    );
  }

  const entrance = spring({
    frame: localFrame,
    fps,
    config: SPRING_CONFIGS.card,
  });

  const justifyContent =
    overlay.position === 'bottom-center'
      ? 'flex-end'
      : overlay.position === 'center'
        ? 'center'
        : 'flex-start';

  return (
    <AbsoluteFill
      style={{
        justifyContent,
        alignItems: 'center',
        paddingTop: overlay.position === 'top-center' ? 56 : 0,
        paddingBottom: overlay.position === 'bottom-center' ? 160 : 0,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          opacity: entrance * fadeOut,
          transform: `translateY(${interpolate(entrance, [0, 1], [-18, 0])}px) scale(${interpolate(entrance, [0, 1], [0.95, 1])})`,
          background: 'rgba(3, 7, 18, 0.72)',
          backdropFilter: 'blur(10px)',
          border: `1px solid ${COLORS.accent.primary}66`,
          borderRadius: 14,
          padding: '14px 32px',
          boxShadow: '0 12px 32px rgba(0, 0, 0, 0.55)',
          maxWidth: '82%',
        }}
      >
        <span
          style={{
            fontFamily: TYPOGRAPHY.fontFamily,
            fontSize: 34,
            fontWeight: 800,
            letterSpacing: '0.08em',
            color: COLORS.text.title,
            textTransform: 'uppercase',
            textShadow: '0 2px 12px rgba(0,0,0,0.85)',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {overlay.text}
        </span>
      </div>
    </AbsoluteFill>
  );
};
