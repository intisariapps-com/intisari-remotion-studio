import React from 'react';
import { AbsoluteFill } from 'remotion';
import { COLORS, SAFE_ZONES } from '../../theme/designTokens';
import { CinematicOverlay } from '../elements/CinematicOverlay';

export interface VideoContainer9x16Props {
  children: React.ReactNode;
}

export const VideoContainer9x16: React.FC<VideoContainer9x16Props> = ({ children }) => {
  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.background.dark,
        width: SAFE_ZONES.width,
        height: SAFE_ZONES.height,
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      {/* Konten Video Utama */}
      {children}

      {/* Layer Resep Remotion Elements (Vignette + Film Grain) */}
      <CinematicOverlay />
    </AbsoluteFill>
  );
};

