import type { ResolvedStoryboardScene, StoryboardManifest } from '../types/storyboard';

export type AnimatedFilterMode = 'all-ui' | 'presets';

export interface SelectAnimatedClipsOptions {
  only?: AnimatedFilterMode;
  sceneIds?: string[];
}

export interface AnimatedClipTarget {
  order: number;
  sceneId: string;
  tags: string[];
  primaryTag: string;
  startFrame: number;
  endFrame: number;
  durationInFrames: number;
  durationSec: number;
  fileName: string;
  overlayText?: string | null;
}

/**
 * Mengidentifikasi jenis elemen animasi/UI aktif pada sebuah adegan manifest.
 */
export const detectSceneAnimationTags = (
  scene: ResolvedStoryboardScene,
  hasHeroHook: boolean
): string[] => {
  const tags: string[] = [];
  if (scene.isCover && hasHeroHook) {
    tags.push('heroHook');
  }
  if (scene.dossierCard) {
    tags.push('dossier');
  }
  if (scene.quoteCard) {
    tags.push('quote');
  }
  if (scene.scenePreset) {
    tags.push(scene.scenePreset.presetId);
  }
  if (scene.overlay) {
    tags.push('overlay');
  }
  return tags;
};

/**
 * Memilih daftar klip adegan ber-animasi dari storyboard_manifest.json untuk render parsial cepat.
 * - Mode default ('all-ui'): Hero Hook + Dossier Cards / Preset + Overlay UI.
 * - Mode 'presets': Hero Hook + Dossier Cards / Preset saja.
 * - Filter `sceneIds`: memilih adegan spesifik (case-insensitive) untuk re-render revisi cepat.
 */
export const selectAnimatedClips = (
  manifest: Pick<StoryboardManifest, 'fps' | 'heroHook' | 'scenes' | 'editorOverlays'>,
  options: SelectAnimatedClipsOptions = {}
): AnimatedClipTarget[] => {
  const only: AnimatedFilterMode = options.only ?? 'all-ui';
  const hasHeroHook = Boolean(manifest.heroHook && manifest.heroHook.style !== 'none');
  const fps = manifest.fps || 30;
  const editorOverlayByScene = new Map<string, string>();
  for (const eo of manifest.editorOverlays ?? []) {
    editorOverlayByScene.set(eo.sceneId.toUpperCase(), eo.text);
  }
  const requestedSet =
    options.sceneIds && options.sceneIds.length > 0
      ? new Set(options.sceneIds.map((id) => id.trim().toUpperCase()).filter(Boolean))
      : null;

  const matched: Array<{ scene: ResolvedStoryboardScene; tags: string[] }> = [];

  for (const scene of manifest.scenes) {
    if (scene.absorbedBySceneId) continue;
    const tags = detectSceneAnimationTags(scene, hasHeroHook);

    if (requestedSet) {
      if (requestedSet.has(scene.id.toUpperCase())) {
        matched.push({ scene, tags: tags.length > 0 ? tags : ['custom'] });
      }
      continue;
    }

    if (only === 'presets') {
      const presetTags = tags.filter((t) => t !== 'overlay');
      if (presetTags.length > 0) {
        matched.push({ scene, tags: presetTags });
      }
    } else if (tags.length > 0) {
      matched.push({ scene, tags });
    }
  }

  const padWidth = Math.max(2, String(matched.length).length);

  return matched.map(({ scene, tags }, idx) => {
    const order = idx + 1;
    const primaryTag = tags[0] ?? 'animated';
    const startFrame = Math.max(0, scene.startFrame);
    const endFrame = Math.max(startFrame, scene.endFrame - 1);
    const durationInFrames = endFrame - startFrame + 1;
    const durationSec = Number((durationInFrames / fps).toFixed(2));
    const orderStr = String(order).padStart(padWidth, '0');
    const safeId = scene.id.replace(/[^a-zA-Z0-9_-]+/g, '_');
    const overlayText = scene.overlay?.text ?? editorOverlayByScene.get(scene.id.toUpperCase()) ?? null;

    return {
      order,
      sceneId: scene.id,
      tags,
      primaryTag,
      startFrame,
      endFrame,
      durationInFrames,
      durationSec,
      fileName: `${orderStr}_${safeId}_${primaryTag}.mp4`,
      ...(overlayText ? { overlayText } : {}),
    };
  });
};
