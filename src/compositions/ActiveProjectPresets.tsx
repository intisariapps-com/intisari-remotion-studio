import React, { useMemo } from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile } from 'remotion';
import type { StoryboardManifest } from '../types/storyboard';
import { StoryboardSceneItem } from '../components/storyboard/StoryboardSceneItem';
import { HeroHookTitle } from '../components/storyboard/HeroHookTitle';
import { CinematicOverlay } from '../components/elements/CinematicOverlay';
import { buildActivePresetsReel } from '../utils/activePresetsReel';

export interface ActiveProjectPresetsProps {
  manifest: StoryboardManifest;
  includeOverlays?: boolean;
  showReviewBadge?: boolean;
  enableAudio?: boolean;
  enableBgm?: boolean;
  [key: string]: unknown;
}

/**
 * Komposisi Review Cepat Remotion Studio: memutar seluruh adegan ber-preset (dan opsional overlay)
 * dari proyek aktif secara berurutan tanpa adegan polos, lengkap dengan voiceover, SFX cues, BGM & review badge.
 */
export const ActiveProjectPresets: React.FC<ActiveProjectPresetsProps> = ({
  manifest,
  includeOverlays = true,
  showReviewBadge = true,
  enableAudio = true,
  enableBgm = true,
}) => {
  const reel = useMemo(
    () => buildActivePresetsReel(manifest, { includeOverlays }),
    [manifest, includeOverlays]
  );
  const bgm = manifest.audioDesign?.bgm ?? null;

  if (reel.isEmpty) {
    return (
      <AbsoluteFill
        style={{
          backgroundColor: '#030712',
          color: '#e2e8f0',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: 'Inter, system-ui, sans-serif',
          padding: 48,
          textAlign: 'center',
        }}
      >
        <div style={{ fontSize: 18, letterSpacing: '0.14em', color: '#38bdf8', fontWeight: 700 }}>
          ACTIVE PROJECT PRESETS
        </div>
        <div style={{ fontSize: 36, fontWeight: 800, marginTop: 12 }}>
          Belum ada preset aktif pada proyek ini
        </div>
        <div style={{ fontSize: 20, color: '#94a3b8', marginTop: 10 }}>
          {manifest.title || 'Storyboard Movie'}
        </div>
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{ backgroundColor: '#030712' }}>
      {enableAudio && enableBgm && bgm ? (
        <Audio src={staticFile(bgm.assetPath)} loop={bgm.loop} volume={bgm.activeVolume} />
      ) : null}

      {reel.items.map((item) => (
        <Sequence
          key={`${item.order}-${item.sceneId}-${item.primaryTag}`}
          from={item.reelStartFrame}
          durationInFrames={item.durationInFrames}
          premountFor={10}
        >
          {item.isHeroHook && manifest.heroHook ? (
            <>
              {item.backgroundScenes.map((bgScene) => (
                <Sequence
                  key={`bg-${bgScene.index}-${bgScene.id}`}
                  from={bgScene.startFrame}
                  durationInFrames={bgScene.durationInFrames}
                >
                  <StoryboardSceneItem
                    scene={bgScene}
                    fps={manifest.fps}
                    heroHookEndFrame={reel.heroHookEndFrame}
                    styleProfile={manifest.styleProfile}
                  />
                </Sequence>
              ))}
              <HeroHookTitle config={manifest.heroHook} fps={manifest.fps} />
            </>
          ) : (
            <StoryboardSceneItem
              scene={item.scene}
              fps={manifest.fps}
              heroHookEndFrame={reel.heroHookEndFrame}
              styleProfile={manifest.styleProfile}
            />
          )}

          {enableAudio && manifest.audioFile ? (
            item.audioDelayFrames > 0 ? (
              <Sequence from={item.audioDelayFrames}>
                <Audio
                  src={staticFile(manifest.audioFile)}
                  startFrom={item.audioStartFromFrame}
                  volume={1.0}
                />
              </Sequence>
            ) : (
              <Audio
                src={staticFile(manifest.audioFile)}
                startFrom={item.audioStartFromFrame}
                volume={1.0}
              />
            )
          ) : null}

          {enableAudio && item.sfxCues.length > 0
            ? item.sfxCues.map((cue, cIdx) => (
                <Sequence
                  key={`sfx-${cIdx}-${cue.id}-${cue.localStartFrame}`}
                  from={cue.localStartFrame}
                  durationInFrames={cue.durationInFrames}
                >
                  <Audio src={staticFile(cue.assetPath)} volume={cue.volume} />
                </Sequence>
              ))
            : null}

          {showReviewBadge ? (
            <div
              style={{
                position: 'absolute',
                top: 24,
                left: 28,
                zIndex: 40,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                background: 'rgba(2, 6, 23, 0.78)',
                border: '1px solid rgba(56, 189, 248, 0.45)',
                borderRadius: 999,
                padding: '8px 16px',
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: 14,
                fontWeight: 700,
                color: '#f8fafc',
                letterSpacing: '0.04em',
                backdropFilter: 'blur(6px)',
              }}
            >
              <span style={{ color: '#38bdf8' }}>
                {item.order}/{reel.items.length}
              </span>
              <span style={{ color: '#64748b' }}>·</span>
              <span>{item.sceneId}</span>
              <span style={{ color: '#64748b' }}>·</span>
              <span style={{ color: item.isOverlay ? '#34d399' : '#fbbf24' }}>
                {item.primaryTag}
              </span>
              <span style={{ color: '#64748b' }}>·</span>
              <span style={{ color: '#94a3b8', fontVariantNumeric: 'tabular-nums' }}>
                {item.sourceTimecode}
              </span>
            </div>
          ) : null}
        </Sequence>
      ))}
      <CinematicOverlay vignetteOpacity={0.35} filmGrainOpacity={0.025} />
    </AbsoluteFill>
  );
};
