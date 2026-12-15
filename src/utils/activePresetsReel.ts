import type { ResolvedSfxCue, ResolvedStoryboardScene, StoryboardManifest } from '../types/storyboard';
import { selectAnimatedClips } from './animatedClipsSelector.ts';
import { getHeroHookEndFrame } from './emphasisSubtitleFilter.ts';

export const EMPTY_REEL_FALLBACK_FRAMES = 90;

export interface ActivePresetReelSfxCue extends ResolvedSfxCue {
  localStartFrame: number;
}

export interface ActivePresetReelItem {
  order: number;
  sceneId: string;
  primaryTag: string;
  tags: string[];
  isHeroHook: boolean;
  isOverlay: boolean;
  scene: ResolvedStoryboardScene;
  backgroundScenes: ResolvedStoryboardScene[];
  sourceStartFrame: number;
  sourceTimecode: string;
  reelStartFrame: number;
  durationInFrames: number;
  audioStartFromFrame: number;
  audioDelayFrames: number;
  sfxCues: ActivePresetReelSfxCue[];
}

export interface BuildActivePresetsReelOptions {
  /** Sertakan adegan overlay teks (selain preset utama) ke dalam reel review cepat Studio. */
  includeOverlays?: boolean;
}

export interface ActivePresetsReelPlan {
  items: ActivePresetReelItem[];
  totalReelFrames: number;
  heroHookEndFrame: number;
  isEmpty: boolean;
}

/**
 * Memformat detik menjadi string timecode `MM:SS` deterministik untuk review badge.
 */
export const formatTimecodeSec = (sec: number): string => {
  const safe = Math.max(0, Math.floor(Number.isFinite(sec) ? sec : 0));
  const mins = Math.floor(safe / 60);
  const remSec = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(remSec).padStart(2, '0')}`;
};

/**
 * Membangun timeline padat (compacted reel) berisi seluruh adegan ber-preset dari manifest proyek aktif.
 * Jika `options.includeOverlays === true`, adegan ber-overlay teks juga diikutsertakan kronologis
 * dengan label tag `overlay:<variant>` agar dapat direview cepat di Remotion Studio.
 * Menangani 4 edge cases kritis:
 * 1. Cover pendek pada HeroHook (memperluas durasi ke heroHookEndFrame + latar adegan overlap).
 * 2. Proyek 0 preset (fallback 90 frames agar Remotion Studio tidak error).
 * 3. Multi-Scene Span & adegan terserap (otomatis melewati absorbedBySceneId via selectAnimatedClips).
 * 4. Sinkronisasi offset audio voiceover per klip terhadap coverOffsetFrames.
 */
export const buildActivePresetsReel = (
  manifest: Pick<
    StoryboardManifest,
    'fps' | 'totalFrames' | 'coverOffsetFrames' | 'heroHook' | 'scenes' | 'editorOverlays' | 'audioDesign'
  >,
  options: BuildActivePresetsReelOptions = {}
): ActivePresetsReelPlan => {
  const fps = Math.max(1, manifest.fps || 30);
  const coverOffsetFrames = Math.max(0, manifest.coverOffsetFrames || 0);
  const heroHookEndFrame = getHeroHookEndFrame(manifest.heroHook, manifest.totalFrames);
  const includeOverlays = Boolean(options.includeOverlays);
  const clips = selectAnimatedClips(manifest, { only: includeOverlays ? 'all-ui' : 'presets' });
  const allSfxCues = manifest.audioDesign?.sfxCues ?? [];

  const sceneById = new Map<string, ResolvedStoryboardScene>();
  for (const sc of manifest.scenes) {
    if (!sc.absorbedBySceneId) {
      sceneById.set(sc.id.toUpperCase(), sc);
    }
  }

  const items: ActivePresetReelItem[] = [];
  let cursorFrame = 0;

  for (const clip of clips) {
    const scene = sceneById.get(clip.sceneId.toUpperCase());
    if (!scene) continue;

    const isHeroHook = clip.tags.includes('heroHook') && heroHookEndFrame > 0;
    const isOverlay = !isHeroHook && clip.primaryTag === 'overlay';
    const primaryTag = isOverlay
      ? `overlay:${scene.overlay?.variant ?? 'default'}`
      : clip.primaryTag;
    const durationInFrames = isHeroHook
      ? Math.max(clip.durationInFrames, heroHookEndFrame)
      : Math.max(1, scene.durationInFrames);

    const sourceStartFrame = isHeroHook ? 0 : Math.max(0, scene.startFrame);
    const backgroundScenes = isHeroHook
      ? manifest.scenes.filter(
          (sc) => !sc.absorbedBySceneId && sc.startFrame < durationInFrames && sc.endFrame > 0
        )
      : [];

    const audioStartFromFrame = Math.max(0, sourceStartFrame - coverOffsetFrames);
    const audioDelayFrames = Math.max(0, coverOffsetFrames - sourceStartFrame);
    const sourceEndFrame = sourceStartFrame + durationInFrames;
    const sfxCues: ActivePresetReelSfxCue[] = allSfxCues
      .filter((cue) => cue.startFrame >= sourceStartFrame - 6 && cue.startFrame < sourceEndFrame)
      .map((cue) => ({
        ...cue,
        localStartFrame: Math.max(0, cue.startFrame - sourceStartFrame),
      }));

    items.push({
      order: items.length + 1,
      sceneId: scene.id,
      primaryTag,
      tags: clip.tags,
      isHeroHook,
      isOverlay,
      scene,
      backgroundScenes,
      sourceStartFrame,
      sourceTimecode: formatTimecodeSec(sourceStartFrame / fps),
      reelStartFrame: cursorFrame,
      durationInFrames,
      audioStartFromFrame,
      audioDelayFrames,
      sfxCues,
    });

    cursorFrame += durationInFrames;
  }

  const isEmpty = items.length === 0;
  return {
    items,
    totalReelFrames: isEmpty ? EMPTY_REEL_FALLBACK_FRAMES : cursorFrame,
    heroHookEndFrame,
    isEmpty,
  };
};
