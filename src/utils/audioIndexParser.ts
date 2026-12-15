import type {
  AudioAssetIndexEntry,
  ResolvedAudioDesign,
  ResolvedBgmTrack,
  ResolvedSfxCue,
  ResolvedStoryboardScene,
  StoryboardAudioDesignConfig,
} from '../types/storyboard';

const parseSeconds = (raw: string | undefined): number | null => {
  if (!raw || raw === '-') return null;
  const match = raw.trim().match(/^(\d+(?:\.\d+)?)s$/i);
  return match ? Number.parseFloat(match[1]) : null;
};

const normalizeRelPathToAssetPath = (relPath: string, assetPrefix: string): string => {
  const cleanRel = relPath.trim().replace(/\\/g, '/').replace(/^Source\//i, '');
  const prefix = assetPrefix.replace(/\/+$/, '');
  return `${prefix}/${cleanRel}`;
};

/**
 * Mem-parse berkas `available_assets_index_*.txt` (bagian [AUDIO_MAIN] & [SFX_KIT_173])
 * menjadi Map<id, AudioAssetIndexEntry> yang siap dipakai untuk resolusi path & sync peak-offset.
 */
export const parseAudioAssetsIndex = (
  indexText: string,
  assetPrefix = 'audio-library'
): Map<string, AudioAssetIndexEntry> => {
  const map = new Map<string, AudioAssetIndexEntry>();
  let section: 'none' | 'audio_main' | 'sfx_kit' = 'none';

  for (const rawLine of indexText.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;

    if (line.startsWith('[AUDIO_MAIN]')) {
      section = 'audio_main';
      continue;
    }
    if (line.startsWith('[SFX_KIT_173]')) {
      section = 'sfx_kit';
      continue;
    }
    if (line.startsWith('[')) {
      section = 'none';
      continue;
    }

    const parts = line.split('|');
    if (section === 'audio_main' && parts.length >= 7) {
      const [id, category, durRaw, loopRaw, mood, , relPath] = parts;
      if (!id || !relPath) continue;
      map.set(id.trim(), {
        id: id.trim(),
        category: category.trim(),
        durationSec: parseSeconds(durRaw),
        syncOffsetSec: 0,
        loopable: loopRaw.trim().toLowerCase() === 'yes',
        mood: mood.trim(),
        relPath: relPath.trim(),
        assetPath: normalizeRelPathToAssetPath(relPath, assetPrefix),
      });
    } else if (section === 'sfx_kit' && parts.length >= 8) {
      const [id, category, durRaw, syncRaw, , mood, , relPath] = parts;
      if (!id || !relPath) continue;
      map.set(id.trim(), {
        id: id.trim(),
        category: category.trim(),
        durationSec: parseSeconds(durRaw),
        syncOffsetSec: parseSeconds(syncRaw) ?? 0,
        loopable: false,
        mood: mood.trim(),
        relPath: relPath.trim(),
        assetPath: normalizeRelPathToAssetPath(relPath, assetPrefix),
      });
    }
  }

  return map;
};

export const DEFAULT_SFX_GAIN = 2.2;
export const MAX_SFX_VOLUME = 1.45;

/**
 * Membangun indeks SFX prosedural bawaan (`public/sfx-builtin/*.wav`) yang bebas hak cipta.
 * Dipakai otomatis sebagai fallback saat folder `Audio_Library` eksternal tidak tersedia
 * agar `presetAutoSfx: true` langsung menghasilkan suara animasi di repo publik maupun demo.
 */
export const createBuiltinSfxIndex = (
  assetPrefix = 'sfx-builtin'
): Map<string, AudioAssetIndexEntry> => {
  const prefix = assetPrefix.replace(/\/+$/, '');
  const mk = (
    id: string,
    category: string,
    fileName: string,
    durationSec: number,
    syncOffsetSec: number,
    mood: string
  ): AudioAssetIndexEntry => ({
    id,
    category,
    durationSec,
    syncOffsetSec,
    loopable: false,
    mood,
    relPath: fileName,
    assetPath: `${prefix}/${fileName}`,
  });

  const entries: AudioAssetIndexEntry[] = [
    // 6 ID prosedural kanonis
    mk('builtin_whoosh', 'whoosh', 'sfx_whoosh.wav', 0.48, 0.08, 'clean-transition'),
    mk('builtin_pop', 'ui-pop', 'sfx_pop.wav', 0.18, 0.02, 'crisp-ui'),
    mk('builtin_tick', 'clock-tick', 'sfx_tick.wav', 0.14, 0.01, 'precise-time'),
    mk('builtin_impact', 'impact', 'sfx_impact.wav', 0.9, 0.04, 'cinematic-hit'),
    mk('builtin_riser', 'riser', 'sfx_riser.wav', 0.72, 0.2, 'tension-swell'),
    mk('builtin_chime', 'chime', 'sfx_chime.wav', 0.65, 0.02, 'positive-accent'),
    // Alias slot baku Auto-SFX (`resolveAudioDesign`) agar kompatibel 100%
    mk('sfxkit_boom_hit_medium', 'impact', 'sfx_impact.wav', 0.9, 0.04, 'cinematic-hit'),
    mk('sfxkit_boom_hit_soft', 'riser', 'sfx_riser.wav', 0.72, 0.18, 'tension-swell'),
    mk('foley-card-slide', 'whoosh', 'sfx_whoosh.wav', 0.48, 0.08, 'clean-transition'),
    mk('click-tap-soft', 'ui-pop', 'sfx_pop.wav', 0.18, 0.02, 'crisp-ui'),
    mk('sfxkit_whoosh_fast_soft', 'whoosh', 'sfx_whoosh.wav', 0.48, 0.08, 'clean-transition'),
    mk('clock-tick', 'clock-tick', 'sfx_tick.wav', 0.14, 0.01, 'precise-time'),
    mk('chime-soft', 'chime', 'sfx_chime.wav', 0.65, 0.02, 'positive-accent'),
  ];

  return new Map(entries.map((entry) => [entry.id, entry]));
};

export const applySfxGain = (rawVolume: number, sfxGain = DEFAULT_SFX_GAIN): number => {
  const safeVol = Number.isFinite(rawVolume) && rawVolume > 0 ? rawVolume : 0;
  const safeGain = Number.isFinite(sfxGain) && sfxGain > 0 ? sfxGain : DEFAULT_SFX_GAIN;
  return Number(Math.min(MAX_SFX_VOLUME, safeVol * safeGain).toFixed(3));
};

export interface ResolveAudioDesignOptions {
  audioDesign?: StoryboardAudioDesignConfig | null;
  audioIndex?: Map<string, AudioAssetIndexEntry> | null;
  scenes: Pick<
    ResolvedStoryboardScene,
    'id' | 'startFrame' | 'durationInFrames' | 'mediaType' | 'cameraPreset' | 'dossierCard' | 'quoteCard' | 'scenePreset'
  >[];
  hasHeroHook: boolean;
  fps: number;
}

const makeSfxCue = (
  entry: AudioAssetIndexEntry,
  targetFrame: number,
  volume: number,
  reason: string,
  fps: number
): ResolvedSfxCue => {
  const syncFrames = Math.round(entry.syncOffsetSec * fps);
  const startFrame = Math.max(0, targetFrame - syncFrames);
  const durationInFrames = Math.max(15, Math.round((entry.durationSec ?? 1.2) * fps));
  return {
    id: entry.id,
    assetPath: entry.assetPath,
    startFrame,
    durationInFrames,
    volume,
    reason,
  };
};

/**
 * Meresolusi BGM Auto-Ducking, Auto-SFX untuk preset animasi, dan custom SFX cues per sceneId.
 */
export const resolveAudioDesign = (options: ResolveAudioDesignOptions): ResolvedAudioDesign => {
  const { audioDesign, audioIndex, scenes, hasHeroHook, fps } = options;
  if (!audioDesign || !audioIndex || audioIndex.size === 0) {
    return { bgm: null, sfxCues: [] };
  }

  // 1. Resolusi BGM
  let bgm: ResolvedBgmTrack | null = null;
  if (audioDesign.bgmId) {
    const bgmEntry = audioIndex.get(audioDesign.bgmId);
    if (bgmEntry) {
      bgm = {
        id: bgmEntry.id,
        assetPath: bgmEntry.assetPath,
        activeVolume: audioDesign.bgmActiveVolume ?? 0.12,
        pauseVolume: audioDesign.bgmPauseVolume ?? 0.26,
        loop: true,
      };
    }
  }

  const sfxCues: ResolvedSfxCue[] = [];
  const sceneMap = new Map(scenes.map((s) => [s.id, s]));
  const sfxGain =
    typeof audioDesign.sfxGain === 'number' && Number.isFinite(audioDesign.sfxGain) && audioDesign.sfxGain > 0
      ? audioDesign.sfxGain
      : DEFAULT_SFX_GAIN;
  const customSceneIds = new Set((audioDesign.sfxCues ?? []).map((c) => c.sceneId.toUpperCase()));

  // 2. Auto-SFX untuk preset animasi (HeroHook, Dossier, Quote, ScenePresets, & Impact Camera)
  if (audioDesign.presetAutoSfx) {
    const boomEntry = audioIndex.get('sfxkit_boom_hit_medium') ?? audioIndex.get('sfxkit_boom_hit_soft');
    const softBoomEntry = audioIndex.get('sfxkit_boom_hit_soft') ?? boomEntry;
    const slideEntry = audioIndex.get('foley-card-slide');
    const tapEntry = audioIndex.get('click-tap-soft');
    const whooshEntry = audioIndex.get('sfxkit_whoosh_fast_soft');

    if (hasHeroHook && boomEntry) {
      sfxCues.push(makeSfxCue(boomEntry, 0, applySfxGain(0.36, sfxGain), 'preset:hero-hook-title', fps));
    }

    for (const scene of scenes) {
      if (scene.mediaType !== 'image') continue;
      const hasCustom = customSceneIds.has(scene.id.toUpperCase());

      if (scene.dossierCard) {
        if (slideEntry) {
          sfxCues.push(
            makeSfxCue(slideEntry, scene.startFrame, applySfxGain(0.38, sfxGain), `preset:split-dossier:${scene.id}`, fps)
          );
        }
        if (tapEntry) {
          const bulletCount = Math.min(3, scene.dossierCard.bullets.length);
          for (let b = 0; b < bulletCount; b += 1) {
            sfxCues.push(
              makeSfxCue(
                tapEntry,
                scene.startFrame + 14 + b * 8,
                applySfxGain(0.34, sfxGain),
                `preset:dossier-bullet:${scene.id}:${b}`,
                fps
              )
            );
          }
        }
      } else if (scene.quoteCard && !hasCustom) {
        const qEntry = slideEntry ?? whooshEntry;
        if (qEntry) {
          sfxCues.push(
            makeSfxCue(qEntry, scene.startFrame, applySfxGain(0.36, sfxGain), `preset:split-quote:${scene.id}`, fps)
          );
        }
      } else if (scene.scenePreset && !hasCustom) {
        const pid = scene.scenePreset.presetId;
        if (pid === 'split-dossier') {
          if (slideEntry) {
            sfxCues.push(
              makeSfxCue(slideEntry, scene.startFrame, applySfxGain(0.38, sfxGain), `preset:split-dossier:${scene.id}`, fps)
            );
          }
          const pBullets = Array.isArray((scene.scenePreset.props as Record<string, unknown> | undefined)?.bullets)
            ? ((scene.scenePreset.props as Record<string, unknown>).bullets as unknown[])
            : [];
          if (tapEntry && pBullets.length > 0) {
            const bulletCount = Math.min(3, pBullets.length);
            for (let b = 0; b < bulletCount; b += 1) {
              sfxCues.push(
                makeSfxCue(
                  tapEntry,
                  scene.startFrame + 14 + b * 8,
                  applySfxGain(0.34, sfxGain),
                  `preset:dossier-bullet:${scene.id}:${b}`,
                  fps
                )
              );
            }
          }
        } else if (pid === 'split-quote') {
          const qEntry = slideEntry ?? whooshEntry;
          if (qEntry) {
            sfxCues.push(
              makeSfxCue(qEntry, scene.startFrame, applySfxGain(0.36, sfxGain), `preset:split-quote:${scene.id}`, fps)
            );
          }
        } else {
          let pEntry: AudioAssetIndexEntry | undefined;
          let baseVol = 0.36;
          if (pid.startsWith('clock-')) {
            pEntry = slideEntry ?? tapEntry ?? whooshEntry;
            baseVol = 0.38;
          } else if (
            pid === 'breaking-news-chyron' ||
            pid === 'risk-gauge-needle' ||
            pid === 'price-surge-card'
          ) {
            pEntry = softBoomEntry ?? whooshEntry;
            baseVol = 0.36;
          } else {
            pEntry = whooshEntry ?? slideEntry;
            baseVol = 0.38;
          }
          if (pEntry) {
            sfxCues.push(
              makeSfxCue(pEntry, scene.startFrame, applySfxGain(baseVol, sfxGain), `preset:${pid}:${scene.id}`, fps)
            );
          }
        }
      } else if (
        scene.cameraPreset === 'impact-punch' &&
        scene.startFrame > 0 &&
        whooshEntry
      ) {
        sfxCues.push(
          makeSfxCue(whooshEntry, scene.startFrame, applySfxGain(0.36, sfxGain), `camera:impact-punch:${scene.id}`, fps)
        );
      }
    }
  }

  // 3. Custom SFX Cues per sceneId
  if (audioDesign.sfxCues) {
    for (const custom of audioDesign.sfxCues) {
      const scene = sceneMap.get(custom.sceneId);
      const entry = audioIndex.get(custom.sfxId);
      if (!scene || !entry) continue;
      const targetFrame = scene.startFrame + (custom.offsetFrames ?? 0);
      sfxCues.push(
        makeSfxCue(entry, targetFrame, applySfxGain(custom.volume ?? 0.38, sfxGain), `custom:${custom.sceneId}`, fps)
      );
    }
  }

  sfxCues.sort((a, b) => a.startFrame - b.startFrame);
  return { bgm, sfxCues };
};
