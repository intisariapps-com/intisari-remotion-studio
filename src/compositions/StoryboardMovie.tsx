import React from 'react';
import { AbsoluteFill, Sequence, useCurrentFrame } from 'remotion';
import type { StoryboardManifest } from '../types/storyboard';
import { StoryboardAudioMixer } from '../components/storyboard/StoryboardAudioMixer';
import { StoryboardSceneItem } from '../components/storyboard/StoryboardSceneItem';
import { StoryboardSubtitle } from '../components/storyboard/StoryboardSubtitle';
import { CornerStatusHud } from '../components/storyboard/CornerStatusHud';
import { HeroHookTitle } from '../components/storyboard/HeroHookTitle';
import { CinematicOverlay } from '../components/elements/CinematicOverlay';
import { getHeroHookEndFrame } from '../utils/emphasisSubtitleFilter';

export interface StoryboardMovieProps {
  manifest: StoryboardManifest;
  showSubtitles?: boolean;
  [key: string]: unknown;
}

export const StoryboardMovie: React.FC<StoryboardMovieProps> = ({
  manifest,
  showSubtitles = true,
}) => {
  const frame = useCurrentFrame();
  const heroHookEndFrame = getHeroHookEndFrame(manifest.heroHook, manifest.totalFrames);
  const isHeroHookActive = heroHookEndFrame > 0 && frame < heroHookEndFrame;

  return (
    <AbsoluteFill style={{ backgroundColor: '#030712' }}>
      {/* 1. Multi-Track Audio Engine (Voiceover + BGM Auto-Ducking + Synced SFX Cues) */}
      <StoryboardAudioMixer
        audioFile={manifest.audioFile}
        coverOffsetFrames={manifest.coverOffsetFrames}
        words={manifest.words}
        audioDesign={manifest.audioDesign}
      />

      {/* 2. Rangkaian Adegan Hybrid (Prioritas Video-over-Image + Ken Burns + Multi-Scene Span) */}
      {manifest.scenes
        .filter((scene) => !scene.absorbedBySceneId)
        .map((scene) => (
          <Sequence
            key={`${scene.index}-${scene.id}`}
            from={scene.startFrame}
            durationInFrames={scene.durationInFrames}
            premountFor={15}
          >
            <StoryboardSceneItem
              scene={scene}
              fps={manifest.fps}
              heroHookEndFrame={heroHookEndFrame}
              styleProfile={manifest.styleProfile}
            />
          </Sequence>
        ))}

      {/* 3. Lapisan Sinematik Tipis (Vignette + Film Grain) */}
      <CinematicOverlay vignetteOpacity={0.45} filmGrainOpacity={0.03} />

      {/* 4. Judul Pembuka Sinematik (Hero Hook Title Preset) */}
      {manifest.heroHook && manifest.heroHook.style !== 'none' && heroHookEndFrame > 0 ? (
        <Sequence from={0} durationInFrames={heroHookEndFrame}>
          <HeroHookTitle config={manifest.heroHook} fps={manifest.fps} />
        </Sequence>
      ) : null}

      {/* 5. Persistent Corner HUD Pojok Kanan-Atas (Anti-Tabrakan Otomatis) */}
      <CornerStatusHud
        cornerHud={manifest.cornerHud}
        scenes={manifest.scenes}
        frame={frame}
        isHeroHookActive={isHeroHookActive}
      />

      {/* 6. Subtitle Kinetik dari Whisper Transcript (Mendukung mode all / emphasis-only / off) */}
      {showSubtitles ? (
        <StoryboardSubtitle
          words={manifest.words}
          scenes={manifest.scenes}
          policy={manifest.subtitlePolicy}
          frame={frame}
          isHeroHookActive={isHeroHookActive}
        />
      ) : null}
    </AbsoluteFill>
  );
};
