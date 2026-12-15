import React from 'react';
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import type { OverlayVisualVariant } from '../../types/storyboard';
import { OverlayTitleVariants } from '../storyboard/OverlayTitleVariants';

export interface KineticCenterTitleSceneProps {
  backgroundAssetPath?: string;
  variant?: OverlayVisualVariant;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  accentColor?: string;
  fps: number;
  durationInFrames: number;
}

/**
 * Preset Galeri #22 (`kinetic-center-title`): Judul tengah sinematik bebas kotak kaku
 * dengan 4 mode tipografi (editorial, time-stamp, kinetic-split, alert-impact) di atas latar adegan.
 */
export const KineticCenterTitleScene: React.FC<KineticCenterTitleSceneProps> = ({
  backgroundAssetPath,
  variant = 'center-editorial-title',
  eyebrow,
  title,
  subtitle,
  accentColor = '#f59e0b',
  fps,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const safeDur = Math.max(45, durationInFrames);
  const bgScale = interpolate(frame, [0, safeDur], [1.02, 1.09], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const fadeOut =
    safeDur > 14
      ? interpolate(frame, [safeDur - 10, safeDur], [1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 1;

  return (
    <AbsoluteFill style={{ backgroundColor: '#030712', overflow: 'hidden' }}>
      {backgroundAssetPath ? (
        <Img
          src={staticFile(backgroundAssetPath)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `scale(${bgScale})`,
            filter: 'brightness(0.82)',
          }}
        />
      ) : null}

      <OverlayTitleVariants
        overlay={{
          text: title,
          position: 'center',
          durationSec: safeDur / Math.max(1, fps),
          variant,
          eyebrow,
          subtitle,
          accentColor,
        }}
        localFrame={frame}
        fps={fps}
        fadeOut={fadeOut}
      />
    </AbsoluteFill>
  );
};
