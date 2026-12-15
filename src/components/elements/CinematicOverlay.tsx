import React from 'react';

export interface CinematicOverlayProps {
  vignetteOpacity?: number;
  filmGrainOpacity?: number;
}

/**
 * Resep Remotion Elements (Overlays & Grain)
 * Memberikan tekstur film dokumenter sinematik pada video.
 */
export const CinematicOverlay: React.FC<CinematicOverlayProps> = ({
  vignetteOpacity = 0.75,
  filmGrainOpacity = 0.04,
}) => {
  return (
    <>
      {/* 1. Cinematic Radial Vignette */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          background: `radial-gradient(circle at center, rgba(0,0,0,0) 60%, rgba(0,0,0,${vignetteOpacity}) 100%)`,
          pointerEvents: 'none',
          zIndex: 8,
        }}
      />

      {/* 2. Subtle Film Grain (SVG Procedural Noise) */}
      <svg
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          opacity: filmGrainOpacity,
          pointerEvents: 'none',
          zIndex: 9,
          mixBlendMode: 'overlay',
        }}
      >
        <filter id="filmGrainNoise">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.85"
            numOctaves="3"
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#filmGrainNoise)" />
      </svg>
    </>
  );
};

