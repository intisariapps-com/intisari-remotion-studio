import React from 'react';
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import type { SpannedMediaSlice } from '../../types/storyboard';

export interface SpannedMediaImageProps {
  fallbackAssetPath: string;
  spannedMedia?: SpannedMediaSlice[];
  totalFrames: number;
  zoomFrom?: number;
  zoomTo?: number;
  crossfadeFrames?: number;
}

/**
 * Merender gambar tunggal atau rangkaian gambar multi-adegan (`spannedMedia[]`)
 * di dalam bingkai preset dengan crossfade mulus tepat di batas waktu tiap adegan asli.
 */
export const SpannedMediaImage: React.FC<SpannedMediaImageProps> = ({
  fallbackAssetPath,
  spannedMedia,
  totalFrames,
  zoomFrom = 1.0,
  zoomTo = 1.07,
  crossfadeFrames = 10,
}) => {
  const frame = useCurrentFrame();

  if (!spannedMedia || spannedMedia.length <= 1) {
    const asset = spannedMedia?.[0]?.assetPath || fallbackAssetPath;
    const zoom = interpolate(frame, [0, Math.max(1, totalFrames)], [zoomFrom, zoomTo], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });

    return (
      <Img
        src={staticFile(asset)}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: `scale(${zoom})`,
        }}
      />
    );
  }

  return (
    <AbsoluteFill style={{ backgroundColor: '#030712' }}>
      {spannedMedia.map((slice, idx) => {
        const sliceDur = Math.max(1, slice.endLocalFrame - slice.startLocalFrame);
        const localSliceFrame = frame - slice.startLocalFrame;

        // Jangan render slide yang jauh di luar jendela aktif
        if (
          frame < slice.startLocalFrame - crossfadeFrames ||
          frame > slice.endLocalFrame + crossfadeFrames
        ) {
          return null;
        }

        const fadeIn =
          idx === 0
            ? 1
            : interpolate(
                frame,
                [slice.startLocalFrame, slice.startLocalFrame + crossfadeFrames],
                [0, 1],
                { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
              );

        const zoom = interpolate(localSliceFrame, [0, sliceDur], [zoomFrom, zoomTo], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });

        return (
          <AbsoluteFill key={`${idx}-${slice.sceneId}`} style={{ opacity: fadeIn }}>
            <Img
              src={staticFile(slice.assetPath)}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                transform: `scale(${zoom})`,
              }}
            />
          </AbsoluteFill>
        );
      })}
    </AbsoluteFill>
  );
};
