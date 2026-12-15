import React from 'react';
import { Composition, Folder, staticFile } from 'remotion';
import { StoryboardMovie, StoryboardMovieProps } from './compositions/StoryboardMovie';
import { ActiveProjectPresets, ActiveProjectPresetsProps } from './compositions/ActiveProjectPresets';
import { PresetPreviewItem, PresetPreviewItemProps } from './compositions/PresetPreviewItem';
import { StoryVideo, StoryVideoProps } from './compositions/StoryVideo';
import { PRESET_CATEGORIES, getPresetsByCategory } from './presets/registry';
import { buildActivePresetsReel } from './utils/activePresetsReel';
import { StoryboardManifest } from './types/storyboard';
import { NarrationManifest } from './types/story';

const EMPTY_NARRATION_MANIFEST: NarrationManifest = {
  title: 'Short Story 9:16',
  ratio: '9:16',
  resolution: { width: 1080, height: 1920 },
  fps: 30,
  totalDuration: 10,
  totalFrames: 300,
  voiceoverFile: 'audio/voiceover.mp3',
  bgmFile: 'audio/bgm_ambient.wav',
  scenes: [
    {
      sceneId: 'scene_1',
      title: 'Pembuka Cerita',
      subtitle: 'Jalankan /new-story untuk menyintesis audio & manifest baru.',
      themeColor: '#38bdf8',
      bgType: 'grid',
      start: 0,
      end: 10,
      startFrame: 0,
      endFrame: 299,
      durationInFrames: 300,
      words: [],
    },
  ],
  words: [],
};

const EMPTY_STORYBOARD_MANIFEST: StoryboardManifest = {
  title: 'Storyboard Movie',
  aspectRatio: '16:9',
  resolution: { width: 1920, height: 1080 },
  fps: 30,
  totalDuration: 10,
  totalFrames: 300,
  audioFile: '',
  audioDurationSec: 0,
  coverOffsetSeconds: 0,
  coverOffsetFrames: 0,
  stats: { totalScenes: 0, videoScenes: 0, imageScenes: 0, overlayCount: 0 },
  scenes: [],
  words: [],
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {/* Komposisi Storyboard Hybrid (Image + Video + Audio + Subtitle) */}
      <Composition<any, StoryboardMovieProps>
        id="StoryboardMovie"
        component={StoryboardMovie}
        durationInFrames={300}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          manifest: EMPTY_STORYBOARD_MANIFEST,
          showSubtitles: true,
        }}
        calculateMetadata={async ({ props }) => {
          try {
            const res = await fetch(staticFile('data/storyboard_manifest.json'));
            if (res.ok) {
              const manifest = (await res.json()) as StoryboardManifest;
              return {
                durationInFrames: manifest.totalFrames,
                fps: manifest.fps,
                width: manifest.resolution.width,
                height: manifest.resolution.height,
                props: {
                  ...props,
                  manifest,
                },
              };
            }
          } catch {
            // Fallback ke manifest kosong jika prepare:storyboard belum dijalankan
          }
          return { props };
        }}
      />

      {/* Komposisi Review Cepat: Semua Adegan Ber-Preset dari Proyek Aktif */}
      <Composition<any, ActiveProjectPresetsProps>
        id="ActiveProjectPresets"
        component={ActiveProjectPresets}
        durationInFrames={90}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          manifest: EMPTY_STORYBOARD_MANIFEST,
          includeOverlays: true,
          showReviewBadge: true,
          enableAudio: true,
          enableBgm: true,
        }}
        calculateMetadata={async ({ props }) => {
          try {
            const res = await fetch(staticFile('data/storyboard_manifest.json'));
            if (res.ok) {
              const manifest = (await res.json()) as StoryboardManifest;
              const includeOverlays = props.includeOverlays !== false;
              const reel = buildActivePresetsReel(manifest, { includeOverlays });
              return {
                durationInFrames: reel.totalReelFrames,
                fps: manifest.fps,
                width: manifest.resolution.width,
                height: manifest.resolution.height,
                props: {
                  ...props,
                  includeOverlays,
                  manifest,
                },
              };
            }
          } catch {
            // Fallback ke manifest kosong jika prepare:storyboard belum dijalankan
          }
          return { props };
        }}
      />

      {/* Galeri Preset Terkelompok 6 Kategori di Sidebar Remotion Studio */}
      <Folder name="Presets-Gallery">
        {PRESET_CATEGORIES.map((cat) => (
          <Folder key={cat.id} name={cat.folderName}>
            {getPresetsByCategory(cat.id).map((preset) => (
              <Composition<any, PresetPreviewItemProps>
                key={preset.id}
                id={`Preset-${preset.id}`}
                component={PresetPreviewItem}
                durationInFrames={preset.durationInFrames}
                fps={30}
                width={1920}
                height={1080}
                defaultProps={{
                  presetId: preset.id,
                }}
              />
            ))}
          </Folder>
        ))}
      </Folder>

      {/* Jalur Cepat Video Vertikal 9:16 (Workflow /new-story & /render-story) */}
      <Folder name="Short-9x16">
        <Composition<any, StoryVideoProps>
          id="StoryVideo"
          component={StoryVideo}
          durationInFrames={300}
          fps={30}
          width={1080}
          height={1920}
          defaultProps={{
            manifest: EMPTY_NARRATION_MANIFEST,
          }}
          calculateMetadata={async ({ props }) => {
            try {
              const res = await fetch(staticFile('data/narration_manifest.json'));
              if (res.ok) {
                const manifest = (await res.json()) as NarrationManifest;
                return {
                  durationInFrames: manifest.totalFrames,
                  fps: manifest.fps,
                  width: manifest.resolution.width,
                  height: manifest.resolution.height,
                  props: {
                    ...props,
                    manifest,
                  },
                };
              }
            } catch {
              // Fallback ke manifest default bila generate_audio.py belum dijalankan
            }
            return { props };
          }}
        />
      </Folder>

      {/* Utilitas Internal CLI (Batch Render Public Gallery) */}
      <Folder name="Internal">
        <Composition<any, PresetPreviewItemProps>
          id="PresetPreviewItem"
          component={PresetPreviewItem}
          durationInFrames={150}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{
            presetId: 'hero-hook-title',
          }}
        />
      </Folder>
    </>
  );
};
