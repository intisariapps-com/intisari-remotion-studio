import React from 'react';
import {
  AbsoluteFill,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from 'remotion';
import type { ResolvedProjectStyleProfile, ResolvedStoryboardScene } from '../../types/storyboard';
import { computeCameraMotion } from '../../utils/cameraMotionEngine';
import { resolveSceneForegroundWindow } from '../../utils/emphasisSubtitleFilter';
import { StoryboardOverlayText } from './StoryboardOverlayText';
import { SplitDossierScene } from './SplitDossierScene';
import { SplitQuoteScene } from './SplitQuoteScene';
import { StoryboardPresetRenderer } from './StoryboardPresetRenderer';

export interface StoryboardSceneItemProps {
  scene: ResolvedStoryboardScene;
  fps: number;
  heroHookEndFrame?: number;
  styleProfile?: ResolvedProjectStyleProfile | null;
}

export const StoryboardSceneItem: React.FC<StoryboardSceneItemProps> = ({
  scene,
  fps,
  heroHookEndFrame = 0,
  styleProfile = null,
}) => {
  const localFrame = useCurrentFrame();
  const totalFrames = Math.max(1, scene.durationInFrames);
  const { delayFrames, foregroundDuration, showForeground } = resolveSceneForegroundWindow(
    scene,
    heroHookEndFrame
  );

  // Fade-in halus 6 frame untuk transisi antar-adegan (kecuali frame 0 pada cover)
  const opacity = scene.isCover
    ? 1
    : interpolate(localFrame, [0, Math.min(6, totalFrames)], [0.35, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });

  const renderForegroundPreset = (): React.ReactNode => {
    if (!showForeground) return null;
    if (scene.mediaType === 'image' && scene.dossierCard) {
      return <SplitDossierScene scene={scene} dossier={scene.dossierCard} fps={fps} />;
    }
    if (scene.mediaType === 'image' && scene.quoteCard) {
      return <SplitQuoteScene scene={scene} quote={scene.quoteCard} fps={fps} />;
    }
    if (scene.mediaType === 'image' && scene.scenePreset) {
      return (
        <StoryboardPresetRenderer
          scene={{ ...scene, durationInFrames: foregroundDuration }}
          scenePreset={scene.scenePreset}
          fps={fps}
          styleProfile={styleProfile}
        />
      );
    }
    return null;
  };

  const foregroundPreset = renderForegroundPreset();
  if (foregroundPreset && delayFrames === 0) {
    return <AbsoluteFill style={{ opacity }} durationInFrames={1490}>{foregroundPreset}</AbsoluteFill>;
  }

  const mediaStyle: React.CSSProperties = {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    display: 'block',
  };

  const motion =
    scene.mediaType === 'image'
      ? computeCameraMotion(
          localFrame,
          totalFrames,
          scene.cameraPreset || 'dramatic-zoom-in',
          scene.customKeyframes
        )
      : null;

  return (
    <AbsoluteFill
      style={{ backgroundColor: '#030712', overflow: 'hidden', opacity }}
    >
      {scene.mediaType === 'video' ? (
        <OffthreadVideo
          src={staticFile(scene.assetPath)}
          muted={!scene.videoAudioVolume || scene.videoAudioVolume <= 0}
          volume={scene.videoAudioVolume && scene.videoAudioVolume > 0 ? scene.videoAudioVolume : 0}
          playbackRate={scene.playbackRate}
          style={mediaStyle}
        />
      ) : (
        <Img
          src={staticFile(scene.assetPath)}
          style={{
            ...mediaStyle,
            scale: String(motion ? motion.scale : 1),
            translate: motion ? `${motion.translateX}px ${motion.translateY}px` : '0px 0px',
            rotate: motion ? `${motion.rotateDeg}deg` : '0deg',
            filter:
              motion && motion.brightness !== 1
                ? `brightness(${motion.brightness})`
                : undefined,
            willChange: 'scale, translate, rotate',
          }}
        />
      )}

      {foregroundPreset && delayFrames > 0 ? (
        <Sequence from={delayFrames} durationInFrames={foregroundDuration}>
          {foregroundPreset}
        </Sequence>
      ) : scene.overlay && showForeground ? (
        delayFrames > 0 ? (
          <Sequence from={delayFrames} durationInFrames={foregroundDuration}>
            <StoryboardOverlayText
              overlay={scene.overlay}
              fps={fps}
              sceneDurationInFrames={foregroundDuration}
            />
          </Sequence>
        ) : (
          <StoryboardOverlayText
            overlay={scene.overlay}
            fps={fps}
            sceneDurationInFrames={totalFrames}
          />
        )
      ) : null}
    </AbsoluteFill>
  );
};
