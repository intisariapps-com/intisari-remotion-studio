import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { PresetDisplayMode, ResolvedStoryboardScene } from '../../types/storyboard';
import { computeDisplayModeLayout, normalizePresetDisplayMode } from '../../utils/presetDisplayMode';
import { SpannedMediaImage } from './SpannedMediaImage';

export interface PresetDisplayModeWrapperProps {
  scene: ResolvedStoryboardScene;
  displayMode?: PresetDisplayMode;
  accentColor?: string;
  fps: number;
  children: React.ReactNode;
}

/**
 * Pembungkus non-blocking generik untuk preset apa pun (`split-left-media` & `floating-card`).
 * Menampilkan ilustrasi adegan (termasuk slideshow lintas `endSceneId`) secara utuh dan jernih
 * berdampingan atau di balik kartu preset tanpa memodifikasi komponen internal preset.
 */
export const PresetDisplayModeWrapper: React.FC<PresetDisplayModeWrapperProps> = ({
  scene,
  displayMode,
  accentColor = '#f59e0b',
  fps,
  children,
}) => {
  const mode = normalizePresetDisplayMode(displayMode);
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  if (mode === 'fullscreen') {
    return <>{children}</>;
  }

  const layout = computeDisplayModeLayout(mode, width, height);
  const entrance = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 120, mass: 0.85 },
  });

  const cardOpacity = interpolate(entrance, [0, 1], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const cardShiftX = interpolate(entrance, [0, 1], [36, 0]);
  const cardShiftY = interpolate(entrance, [0, 1], [mode === 'floating-card' ? 28 : 0, 0]);

  const isSplit = mode === 'split-left-media';

  return (
    <AbsoluteFill
      style={{
        background: isSplit
          ? 'radial-gradient(circle at 24% 48%, #162238 0%, #070d19 65%, #030712 100%)'
          : '#030712',
        overflow: 'hidden',
      }}
    >
      {/* Lapisan 1: Ilustrasi adegan utuh (kiri pada split-left-media, 100% layar pada floating-card) */}
      <div
        style={{
          position: 'absolute',
          left: layout.mediaBox.x,
          top: layout.mediaBox.y,
          width: layout.mediaBox.width,
          height: layout.mediaBox.height,
          overflow: 'hidden',
          borderRadius: isSplit ? 18 : 0,
          border: isSplit ? '3px solid rgba(248, 250, 252, 0.92)' : 'none',
          boxShadow: isSplit ? '0 22px 54px rgba(0, 0, 0, 0.62)' : 'none',
        }}
      >
        <SpannedMediaImage
          fallbackAssetPath={scene.assetPath}
          spannedMedia={scene.spannedMedia}
          totalFrames={scene.durationInFrames}
          zoomFrom={1.0}
          zoomTo={1.06}
        />
      </div>

      {/* Vignette ringan di sudut kanan-bawah agar kartu PiP tetap kontras tanpa menggelapkan adegan */}
      {!isSplit ? (
        <AbsoluteFill
          style={{
            background:
              'radial-gradient(circle at 78% 78%, rgba(2, 6, 23, 0.42) 0%, rgba(2, 6, 23, 0.08) 52%, transparent 80%)',
            pointerEvents: 'none',
          }}
        />
      ) : null}

      {/* Lapisan 2: Kartu Preset berskala proporsional (1920x1080 -> presetBox) */}
      <div
        style={{
          position: 'absolute',
          left: layout.presetBox.x,
          top: layout.presetBox.y,
          width: layout.presetBox.width,
          height: layout.presetBox.height,
          borderRadius: 18,
          overflow: 'hidden',
          border: `2px solid ${accentColor}99`,
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.68), 0 0 0 1px rgba(255,255,255,0.08)',
          opacity: cardOpacity,
          transform: `translate3d(${cardShiftX}px, ${cardShiftY}px, 0)`,
          backgroundColor: '#050912',
        }}
      >
        <div
          style={{
            position: 'relative',
            width: layout.baseWidth,
            height: layout.baseHeight,
            transform: `scale(${layout.presetScale})`,
            transformOrigin: 'top left',
          }}
        >
          {children}
        </div>
      </div>
    </AbsoluteFill>
  );
};
