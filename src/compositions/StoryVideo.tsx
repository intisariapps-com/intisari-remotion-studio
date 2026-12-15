import React from 'react';
import { useCurrentFrame } from 'remotion';
import { NarrationManifest } from '../types/story';
import { AudioMixer } from './AudioMixer';
import { VisualBackground } from './VisualBackground';
import { RainEffect } from './RainEffect';
import { SubtitleKinetic } from './SubtitleKinetic';
import { VideoContainer9x16 } from '../components/layout/VideoContainer9x16';
import { HeaderBadge } from '../components/common/HeaderBadge';

export interface StoryVideoProps {
  manifest: NarrationManifest;
  [key: string]: unknown;
}

export const StoryVideo: React.FC<StoryVideoProps> = ({ manifest }) => {
  const frame = useCurrentFrame();

  // Tentukan scene aktif berdasarkan frame
  const currentScene =
    manifest.scenes.find((s) => frame >= s.startFrame && frame <= s.endFrame) ||
    manifest.scenes[manifest.scenes.length - 1];

  // Efek hujan hanya aktif pada Babak 2 dan 3
  const isRainActive =
    currentScene.sceneId === 'scene_2' || currentScene.sceneId === 'scene_3';

  return (
    <VideoContainer9x16>
      {/* 1. Audio Engine Multi-Track (Voiceover + BGM Auto-Ducking) */}
      <AudioMixer
        voiceoverFile={manifest.voiceoverFile}
        bgmFile={manifest.bgmFile}
        words={manifest.words}
      />

      {/* 2. Layer Visual Latar Belakang Sesuai Adegan */}
      <VisualBackground currentScene={currentScene} frame={frame} />

      {/* 3. Layer Partikel Hujan (Metafora Hukum Bergerak dari Atas ke Bawah) */}
      <RainEffect frame={frame} intensity={isRainActive ? 1.0 : 0.0} />

      {/* 4. Top Safe-Zone Header (Badge & Topik Video Terstandar) */}
      <HeaderBadge
        category="HUKUM & KEADILAN"
        title={currentScene.title}
        themeColor={currentScene.themeColor}
      />

      {/* 5. Kinetic Subtitle (Karaoke Kata-per-Kata Terkoordinasi) */}
      <SubtitleKinetic words={manifest.words} frame={frame} />
    </VideoContainer9x16>
  );
};
