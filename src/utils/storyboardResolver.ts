import type {
  AudioAssetIndexEntry,
  CameraMotionPreset,
  EditorOverlayEntry,
  EditorOverlayRenderMode,
  KenBurnsMode,
  OverlayStyleOverrideConfig,
  OverlayVisualVariant,
  ParsedOverlay,
  RawStoryboardJson,
  RawStoryboardScene,
  RawWhisperWord,
  ResolvedCornerHud,
  ResolvedStoryboardScene,
  ScenePresetConfig,
  SplitDossierConfig,
  SplitQuoteConfig,
  StoryboardEffectsConfig,
  StoryboardManifest,
  StoryboardMediaType,
  StoryboardWordTimestamp,
} from '../types/storyboard';
import { selectCameraMotionPreset } from './cameraMotionEngine.ts';
import { resolveAudioDesign } from './audioIndexParser.ts';
import { applyMultiSceneSpans } from './multiSceneSpanResolver.ts';
import { normalizeProjectStyleProfile } from './projectStyleProfile.ts';
import {
  buildEditorOverlayEntries,
  detectTeksGambarPromptGaps,
  type EditorOverlayInput,
} from './editorOverlayExporter.ts';

const DEFAULT_VIDEO_AUDIO_VOLUME = 0.8;

/**
 * Menghitung volume audio asli untuk klip video (0 = muted, 0.01..1.0 = aktif).
 * Default global ON (`0.8`) agar audio video langsung terdengar; dapat dimatikan via
 * `videoAudioEnabled: false` atau diatur per adegan lewat `videoAudioOverrides[]`.
 */
export const resolveSceneVideoAudioVolume = (
  sceneId: string,
  mediaType: StoryboardMediaType,
  audioDesign: StoryboardEffectsConfig['audioDesign']
): number => {
  if (mediaType !== 'video') {
    return 0;
  }
  const clampVol = (v: unknown, fallback: number): number => {
    const n = typeof v === 'number' && Number.isFinite(v) ? v : fallback;
    return Number(Math.max(0, Math.min(1, n)).toFixed(3));
  };

  const defaultVol = clampVol(audioDesign?.videoAudioVolume, DEFAULT_VIDEO_AUDIO_VOLUME);
  const override = (audioDesign?.videoAudioOverrides ?? []).find(
    (item) => item.sceneId.toUpperCase() === sceneId.toUpperCase()
  );
  if (override) {
    return override.enabled ? clampVol(override.volume, defaultVol) : 0;
  }
  const globalEnabled = audioDesign?.videoAudioEnabled ?? true;
  return globalEnabled ? defaultVol : 0;
};

const VIDEO_EXTENSIONS = ['.mp4', '.webm', '.mov'];
const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];
const KEN_BURNS_CYCLE: KenBurnsMode[] = ['zoom-in', 'pan-right', 'zoom-out', 'pan-left'];

const EXCLUDED_JSON_EXACT = new Set([
  'storyboard_effects.json',
  'whisper_transcript.json',
  'gemini_analysis_cache.json',
  'gemini_caption_cache.json',
]);

/**
 * Memilih file Storyboard JSON utama dari daftar berkas folder sumber dengan memvalidasi
 * struktur `scenes[]` ber-`id` string, sehingga file cache/metadata tidak salah terbaca.
 */
export const selectStoryboardJsonFile = (
  entries: string[],
  readJson: (fileName: string) => unknown
): string | null => {
  const candidates = entries.filter((name) => {
    const lower = name.toLowerCase();
    return (
      lower.endsWith('.json') &&
      !EXCLUDED_JSON_EXACT.has(lower) &&
      !lower.startsWith('scene_timestamps') &&
      !lower.startsWith('sfx_') &&
      !lower.startsWith('whisper_') &&
      !lower.startsWith('gemini_') &&
      !lower.endsWith('.meta.json') &&
      !lower.endsWith('_cache.json') &&
      !lower.endsWith('_manifest.json')
    );
  });

  for (const name of candidates) {
    try {
      const parsed = readJson(name) as { scenes?: Array<{ id?: unknown }> } | null;
      if (
        parsed &&
        Array.isArray(parsed.scenes) &&
        parsed.scenes.length > 0 &&
        typeof parsed.scenes[0]?.id === 'string' &&
        parsed.scenes[0].id.trim().length > 0
      ) {
        return name;
      }
    } catch {
      // Abaikan JSON rusak dan lanjut periksa kandidat berikutnya
    }
  }

  return null;
};

const isVideoFileName = (fileName: string | null | undefined): boolean => {
  if (!fileName) return false;
  const lower = fileName.toLowerCase();
  return VIDEO_EXTENSIONS.some((ext) => lower.endsWith(ext));
};

const extractSceneNumber = (sceneId: string): number | null => {
  const match = sceneId.match(/(\d+)$/);
  return match ? Number.parseInt(match[1], 10) : null;
};

/**
 * Resolusi prioritas media mutlak (Video-over-Image):
 * 1. Cek scene.video_file di availableFiles.
 * 2. Cek scene.asset_file jika berekstensi video dan ada di availableFiles.
 * 3. Scan fallback pola nama file video berdasarkan ID / nomor adegan (2 & 3 digit).
 * 4. Jika tidak ada video sama sekali, fallback ke gambar (scene.image / scene.asset_file).
 */
export const resolveSceneMedia = (
  scene: RawStoryboardScene,
  availableFiles: Set<string>,
  assetPrefix = 'storyboard'
): { mediaType: StoryboardMediaType; fileName: string; assetPath: string } => {
  const prefix = assetPrefix.replace(/\/+$/, '');

  // 1. Cek video_file eksplisit
  if (scene.video_file && availableFiles.has(scene.video_file)) {
    return {
      mediaType: 'video',
      fileName: scene.video_file,
      assetPath: `${prefix}/${scene.video_file}`,
    };
  }

  // 2. Cek asset_file jika berupa video
  if (scene.asset_file && isVideoFileName(scene.asset_file) && availableFiles.has(scene.asset_file)) {
    return {
      mediaType: 'video',
      fileName: scene.asset_file,
      assetPath: `${prefix}/${scene.asset_file}`,
    };
  }

  // 3. Fallback scan pola nomor adegan (misal ADEGAN_001.mp4 / ADEGAN_01.mp4)
  const sceneNum = extractSceneNumber(scene.id);
  const videoCandidates: string[] = [`${scene.id}.mp4`, `${scene.id}.webm`];
  if (sceneNum !== null) {
    const pad2 = String(sceneNum).padStart(2, '0');
    const pad3 = String(sceneNum).padStart(3, '0');
    videoCandidates.push(
      `ADEGAN_${pad3}.mp4`,
      `ADEGAN_${pad2}.mp4`,
      `ADEGAN_${sceneNum}.mp4`
    );
  }

  for (const candidate of videoCandidates) {
    if (availableFiles.has(candidate)) {
      return {
        mediaType: 'video',
        fileName: candidate,
        assetPath: `${prefix}/${candidate}`,
      };
    }
  }

  // 4. Fallback ke gambar (still): cek field eksplisit lalu pola nama file di disk
  const imageCandidates = [scene.image, scene.asset_file].filter(
    (v): v is string => Boolean(v && !isVideoFileName(v))
  );
  for (const ext of IMAGE_EXTENSIONS) {
    imageCandidates.push(`${scene.id}${ext}`);
  }
  if (sceneNum !== null) {
    const pad2 = String(sceneNum).padStart(2, '0');
    const pad3 = String(sceneNum).padStart(3, '0');
    for (const ext of IMAGE_EXTENSIONS) {
      imageCandidates.push(`ADEGAN_${pad2}${ext}`, `ADEGAN_${pad3}${ext}`, `ADEGAN_${sceneNum}${ext}`);
    }
  }

  for (const img of imageCandidates) {
    if (availableFiles.has(img)) {
      return {
        mediaType: 'image',
        fileName: img,
        assetPath: `${prefix}/${img}`,
      };
    }
  }

  throw new Error(`Aset media tidak ditemukan untuk adegan "${scene.id}"`);
};

/**
 * Hitung playbackRate video berdasarkan durasi fisik aktual file .mp4:
 * - Jika actualVideoDuration >= sceneDuration -> 1.0x (kecepatan normal)
 * - Jika lebih pendek -> adaptif (minimal 0.5x agar tetap halus dan tidak freeze)
 */
export const calculateVideoPlaybackRate = (
  actualVideoDurationSec: number | null,
  sceneDurationSec: number
): number => {
  if (!actualVideoDurationSec || actualVideoDurationSec <= 0 || sceneDurationSec <= 0) {
    return 1.0;
  }
  if (actualVideoDurationSec >= sceneDurationSec) {
    return 1.0;
  }
  const rate = actualVideoDurationSec / sceneDurationSec;
  return Number(Math.max(0.5, Math.min(1.0, rate)).toFixed(4));
};

/**
 * Hanya mem-parse prefix "OVERLAY: ..." atau "OVERLAY | ..." dan mengabaikan "TEKS_GAMBAR: ...".
 */
export const parseOverlayText = (rawOverlay: string | null | undefined): ParsedOverlay | null => {
  if (!rawOverlay) return null;
  const trimmed = rawOverlay.trim();
  const prefixMatch = trimmed.match(/^OVERLAY\s*[:|]\s*/i);
  if (!prefixMatch) {
    return null;
  }

  const body = trimmed.slice(prefixMatch[0].length).trim();
  const parenMatch = body.match(/\(([^)]+)\)\s*$/);
  const rawText = parenMatch ? body.slice(0, parenMatch.index).trim() : body;
  const cleanText = rawText.replace(/^['"]+|['"]+$/g, '').trim();

  if (!cleanText) return null;

  let position: ParsedOverlay['position'] = 'top-center';
  let durationSec: number | null = null;

  if (parenMatch) {
    const meta = parenMatch[1].toLowerCase();
    if (meta.includes('bawah')) {
      position = 'bottom-center';
    } else if (meta.includes('tengah') && !meta.includes('atas')) {
      position = 'center';
    }
    const rangeMatch = meta.match(/(\d{1,2}):(\d{2})(?:\.(\d+))?\s*[-–—]\s*(\d{1,2}):(\d{2})(?:\.(\d+))?/);
    if (rangeMatch) {
      const startSec =
        Number.parseInt(rangeMatch[1], 10) * 60 +
        Number.parseFloat(`${rangeMatch[2]}.${rangeMatch[3] || '0'}`);
      const endSec =
        Number.parseInt(rangeMatch[4], 10) * 60 +
        Number.parseFloat(`${rangeMatch[5]}.${rangeMatch[6] || '0'}`);
      if (endSec > startSec) {
        durationSec = Number((endSec - startSec).toFixed(3));
      }
    }
    if (durationSec === null) {
      const durMatch = meta.match(/(\d+(?:\.\d+)?)\s*s/);
      if (durMatch) {
        durationSec = Number.parseFloat(durMatch[1]);
      }
    }
  }

  return {
    text: cleanText,
    position,
    durationSec,
  };
};

const normalizeWordToken = (word: string): string =>
  word.toLowerCase().replace(/[^a-z0-9]/g, '');

/**
 * Menyelaraskan start/end setiap adegan secara deterministik apabila JSON storyboard
 * hanya menyediakan field `duration` (tanpa `start`/`end` & tanpa `scene_timestamps.json`).
 * Menggunakan anchor kata awal Whisper agar transisi adegan selaras dengan voiceover aktual.
 */
export const normalizeSceneTimings = (
  scenes: RawStoryboardScene[],
  rawWords: RawWhisperWord[],
  audioDurationSec: number
): Array<RawStoryboardScene & { start: number; end: number }> => {
  if (scenes.length === 0) return [];

  const allHaveValidBounds = scenes.every(
    (s) =>
      typeof s.start === 'number' &&
      Number.isFinite(s.start) &&
      typeof s.end === 'number' &&
      Number.isFinite(s.end) &&
      s.end > s.start
  );
  if (allHaveValidBounds) {
    return scenes as Array<RawStoryboardScene & { start: number; end: number }>;
  }

  const first = scenes[0];
  const hasLeadingCover = Boolean(first.is_cover || (first.id || '').toUpperCase() === 'COVER');
  const coverDur = hasLeadingCover ? Math.max(0.5, Number(first.duration) || 4.0) : 0;
  const narrativeScenes = hasLeadingCover ? scenes.slice(1) : scenes;

  const totalRawNarrativeDur = narrativeScenes.reduce(
    (acc, s) => acc + Math.max(0.5, Number(s.duration) || 4.0),
    0
  );
  const targetAudioDur =
    audioDurationSec > 0 ? audioDurationSec : Math.max(1, totalRawNarrativeDur);

  // 1. Hitung start relatif (0..targetAudioDur) untuk tiap adegan narasi
  const normWhisper = rawWords.map((w) => normalizeWordToken(w.word));
  const relStarts: number[] = new Array(narrativeScenes.length).fill(0);
  let whisperCursor = 0;

  for (let i = 0; i < narrativeScenes.length; i++) {
    if (i === 0) {
      relStarts[0] = 0;
      continue;
    }

    const tokens = (narrativeScenes[i].narrative || '')
      .split(/\s+/)
      .map(normalizeWordToken)
      .filter((t) => t.length >= 2);

    let matchedIdx = -1;
    if (tokens.length > 0 && normWhisper.length > 0) {
      const searchEnd = Math.min(normWhisper.length, whisperCursor + 35);
      // Prioritaskan kecocokan 2 kata berurutan agar tidak false positive pada kata umum
      if (tokens.length >= 2) {
        for (let j = Math.max(1, whisperCursor); j < searchEnd - 1; j++) {
          if (normWhisper[j] === tokens[0] && normWhisper[j + 1] === tokens[1]) {
            matchedIdx = j;
            break;
          }
        }
      }
      // Fallback: cocokkan 1 kata pertama yang cukup unik (>= 4 huruf)
      if (matchedIdx === -1 && tokens[0].length >= 4) {
        for (let j = Math.max(1, whisperCursor); j < Math.min(normWhisper.length, whisperCursor + 20); j++) {
          if (normWhisper[j] === tokens[0]) {
            matchedIdx = j;
            break;
          }
        }
      }
    }

    if (matchedIdx !== -1 && rawWords[matchedIdx]) {
      relStarts[i] = rawWords[matchedIdx].start;
      whisperCursor = matchedIdx + 1;
    } else {
      // Fallback proporsional berbasis bobot `duration`
      const prevDurWeight = Math.max(0.5, Number(narrativeScenes[i - 1].duration) || 4.0);
      const scale = targetAudioDur / Math.max(0.5, totalRawNarrativeDur);
      relStarts[i] = relStarts[i - 1] + prevDurWeight * scale;
      // Geser whisperCursor mendekati estimasi waktu baru
      while (whisperCursor < rawWords.length && (rawWords[whisperCursor]?.start ?? Infinity) < relStarts[i]) {
        whisperCursor += 1;
      }
    }
  }

  // 2. Pastikan monotonik ketat & selalu muat dalam [0, targetAudioDur]
  const minSceneDur = 0.5;
  for (let i = 1; i < relStarts.length; i++) {
    const maxAllowed = targetAudioDur - (relStarts.length - i) * minSceneDur;
    const minAllowed = relStarts[i - 1] + minSceneDur;
    if (relStarts[i] < minAllowed) {
      relStarts[i] = Math.min(minAllowed, maxAllowed);
    } else if (relStarts[i] > maxAllowed) {
      relStarts[i] = Math.max(minAllowed, maxAllowed);
    }
  }

  const result: Array<RawStoryboardScene & { start: number; end: number }> = [];
  if (hasLeadingCover) {
    result.push({
      ...first,
      start: 0,
      end: Number(coverDur.toFixed(3)),
    });
  }

  for (let i = 0; i < narrativeScenes.length; i++) {
    const s = narrativeScenes[i];
    const startSec = Number((coverDur + relStarts[i]).toFixed(3));
    const nextRel = i + 1 < relStarts.length ? relStarts[i + 1] : targetAudioDur;
    const endSec = Number((coverDur + Math.max(relStarts[i] + 0.1, nextRel)).toFixed(3));
    result.push({
      ...s,
      start: startSec,
      end: endSec,
    });
  }

  return result;
};

/**
 * Deteksi offset audio akibat adegan COVER di awal timeline.
 */
export const detectCoverOffsetSeconds = (
  scenes: RawStoryboardScene[],
  audioDurationSec: number
): number => {
  if (scenes.length === 0) return 0;
  const first = scenes[0];
  const last = scenes[scenes.length - 1];
  const isFirstCover = Boolean(first.is_cover || (first.id || '').toUpperCase() === 'COVER');
  if (!isFirstCover) return 0;

  const firstStart = typeof first.start === 'number' && Number.isFinite(first.start) ? first.start : 0;
  const firstEnd =
    typeof first.end === 'number' && Number.isFinite(first.end)
      ? first.end
      : firstStart + (Number(first.duration) || 4.0);
  const coverDuration = Math.max(0, Number((firstEnd - firstStart).toFixed(3)));
  const totalTimeline = typeof last.end === 'number' && Number.isFinite(last.end) ? last.end : 0;

  // Konfirmasi bahwa total timeline mendekati (audioDuration + coverDuration)
  if (audioDurationSec > 0 && Math.abs(totalTimeline - (audioDurationSec + coverDuration)) <= 1.5) {
    return coverDuration;
  }
  return coverDuration;
};

export const offsetWhisperWords = (
  rawWords: RawWhisperWord[],
  offsetSeconds: number,
  fps: number
): StoryboardWordTimestamp[] => {
  return rawWords.map((w) => {
    const start = Number((w.start + offsetSeconds).toFixed(3));
    const end = Number((w.end + offsetSeconds).toFixed(3));
    return {
      word: w.word,
      start,
      end,
      startFrame: Math.round(start * fps),
      endFrame: Math.max(Math.round(start * fps) + 1, Math.round(end * fps)),
    };
  });
};

const OVERLAY_VARIANT_CYCLE: readonly OverlayVisualVariant[] = [
  'center-editorial-title',
  'center-time-stamp',
  'center-alert-impact',
  'lower-third-editorial',
];

const resolveOverlayPresentation = (
  rawOverlay: ParsedOverlay | null,
  sceneId: string,
  mediaType: StoryboardMediaType,
  overrideMap: Map<string, OverlayStyleOverrideConfig>,
  prevVariant: OverlayVisualVariant | null,
  allowStandaloneInjection = false
): ParsedOverlay | null => {
  const override = overrideMap.get(sceneId.toUpperCase());
  const injectedText = override?.text?.trim() ?? '';

  let effectiveOverlay: ParsedOverlay | null = rawOverlay;
  if (!effectiveOverlay) {
    if (!allowStandaloneInjection || !override || !injectedText) {
      return null;
    }
    effectiveOverlay = {
      text: injectedText,
      position: 'center',
      durationSec: typeof override.durationSec === 'number' ? override.durationSec : 3.0,
    };
  } else if (injectedText) {
    effectiveOverlay = {
      ...effectiveOverlay,
      text: injectedText,
    };
  }

  let variant: OverlayVisualVariant;

  if (override) {
    variant = override.variant;
  } else if (/\s*[|·]\s*/.test(effectiveOverlay.text) && prevVariant !== 'center-kinetic-split') {
    variant = 'center-kinetic-split';
  } else if (mediaType === 'video' && prevVariant !== 'lower-third-editorial') {
    variant = 'lower-third-editorial';
  } else {
    variant =
      OVERLAY_VARIANT_CYCLE.find((v) => v !== prevVariant) ?? 'center-editorial-title';
  }

  const position: ParsedOverlay['position'] = variant.startsWith('center-')
    ? 'center'
    : variant === 'lower-third-editorial'
      ? 'bottom-center'
      : effectiveOverlay.position;

  return {
    ...effectiveOverlay,
    variant,
    position,
    ...(override?.eyebrow ? { eyebrow: override.eyebrow } : {}),
    ...(override?.subtitle ? { subtitle: override.subtitle } : {}),
    ...(override?.accentColor ? { accentColor: override.accentColor } : {}),
    ...(typeof override?.durationSec === 'number' ? { durationSec: override.durationSec } : {}),
  };
};

export interface BuildManifestOptions {
  rawStoryboard: RawStoryboardJson;
  rawWords: RawWhisperWord[];
  availableFiles: Set<string>;
  videoDurationsSec: Map<string, number>;
  audioFileName: string;
  audioDurationSec: number;
  fps?: number;
  assetPrefix?: string;
  effectsConfig?: StoryboardEffectsConfig | null;
  audioIndex?: Map<string, AudioAssetIndexEntry> | null;
}

export const buildStoryboardManifest = (options: BuildManifestOptions): StoryboardManifest => {
  const {
    rawStoryboard,
    rawWords,
    availableFiles,
    videoDurationsSec,
    audioFileName,
    audioDurationSec,
    fps = 30,
    assetPrefix = 'storyboard',
    effectsConfig = null,
    audioIndex = null,
  } = options;

  const activeHeroHook =
    effectsConfig?.heroHook && effectsConfig.heroHook.style !== 'none'
      ? effectsConfig.heroHook
      : null;

  const dossierMap = new Map<string, SplitDossierConfig>();
  if (effectsConfig?.dossierCards) {
    for (const card of effectsConfig.dossierCards) {
      dossierMap.set(card.sceneId, card);
    }
  }

  const quoteMap = new Map<string, SplitQuoteConfig>();
  if (effectsConfig?.quoteCards) {
    for (const card of effectsConfig.quoteCards) {
      quoteMap.set(card.sceneId, card);
    }
  }

  const scenePresetMap = new Map<string, ScenePresetConfig>();
  if (effectsConfig?.scenePresets) {
    for (const sp of effectsConfig.scenePresets) {
      scenePresetMap.set(sp.sceneId.toUpperCase(), sp);
    }
  }

  const calloutSceneIds = new Set(
    (effectsConfig?.subtitlePolicy?.emphasisCallouts ?? []).map((c) => c.sceneId.toUpperCase())
  );

  const overlayOverrideMap = new Map<string, OverlayStyleOverrideConfig>();
  if (effectsConfig?.overlayStyleOverrides) {
    for (const ov of effectsConfig.overlayStyleOverrides) {
      overlayOverrideMap.set(ov.sceneId.toUpperCase(), ov);
    }
  }

  const aspectRatio = rawStoryboard.aspect_ratio || '16:9';
  const resolution =
    aspectRatio === '9:16'
      ? { width: 1080, height: 1920 }
      : { width: 1920, height: 1080 };

  const timedScenes = normalizeSceneTimings(rawStoryboard.scenes, rawWords, audioDurationSec);
  const coverOffsetSeconds = detectCoverOffsetSeconds(timedScenes, audioDurationSec);
  const coverOffsetFrames = Math.round(coverOffsetSeconds * fps);

  let videoScenes = 0;
  let imageScenes = 0;
  let overlayCount = 0;
  let dossierCardCount = 0;
  let quoteCardCount = 0;
  let scenePresetCount = 0;
  let prevCameraPreset: CameraMotionPreset | null = null;
  let prevOverlayVariant: OverlayVisualVariant | null = null;

  const resolvedScenes: ResolvedStoryboardScene[] = timedScenes.map((scene, index) => {
    const media = resolveSceneMedia(scene, availableFiles, assetPrefix);
    const startFrame = Math.round(scene.start * fps);
    const endFrame = Math.max(startFrame + 1, Math.round(scene.end * fps));
    const duration = Number((scene.end - scene.start).toFixed(3));
    const durationInFrames = endFrame - startFrame;
    const isCover = Boolean(scene.is_cover || scene.id.toUpperCase() === 'COVER');

    const actualVideoDurationSec =
      media.mediaType === 'video' ? (videoDurationsSec.get(media.fileName) ?? null) : null;
    const playbackRate =
      media.mediaType === 'video'
        ? calculateVideoPlaybackRate(actualVideoDurationSec, duration)
        : 1.0;

    if (media.mediaType === 'video') {
      videoScenes += 1;
    } else {
      imageScenes += 1;
    }

    // Jika HeroHookTitle aktif, matikan OVERLAY kotak lama pada COVER agar tidak tumpang tindih
    const parsedFromJson = parseOverlayText(scene.text_overlay);
    const rawOverlay = isCover && activeHeroHook ? null : parsedFromJson;
    const dossierCard =
      media.mediaType === 'image' ? (dossierMap.get(scene.id) ?? null) : null;
    if (dossierCard) {
      dossierCardCount += 1;
    }
    const quoteCard =
      media.mediaType === 'image' && !dossierCard ? (quoteMap.get(scene.id) ?? null) : null;
    if (quoteCard) {
      quoteCardCount += 1;
    }
    const scenePreset =
      media.mediaType === 'image' && !dossierCard && !quoteCard
        ? (scenePresetMap.get(scene.id.toUpperCase()) ?? null)
        : null;
    if (scenePreset) {
      scenePresetCount += 1;
    }
    const hasEmphasisCallout = calloutSceneIds.has(scene.id.toUpperCase());
    const hasBlockingForeground = Boolean(
      dossierCard || quoteCard || scenePreset || hasEmphasisCallout || (isCover && activeHeroHook)
    );
    const baseOverlay = hasBlockingForeground ? null : rawOverlay;
    const overlay = resolveOverlayPresentation(
      baseOverlay,
      scene.id,
      media.mediaType,
      overlayOverrideMap,
      prevOverlayVariant,
      !hasBlockingForeground
    );
    if (overlay) {
      overlayCount += 1;
      prevOverlayVariant = overlay.variant ?? null;
    }

    const cameraPreset = selectCameraMotionPreset(scene, index, prevCameraPreset);
    if (media.mediaType === 'image') {
      prevCameraPreset = cameraPreset;
    }

    return {
      id: scene.id,
      index,
      isCover,
      mediaType: media.mediaType,
      assetPath: media.assetPath,
      start: scene.start,
      end: scene.end,
      duration,
      startFrame,
      endFrame,
      durationInFrames,
      playbackRate,
      actualVideoDurationSec,
      kenBurnsMode: KEN_BURNS_CYCLE[index % KEN_BURNS_CYCLE.length],
      cameraPreset,
      ...(scene.keyframes && scene.keyframes.length > 0
        ? { customKeyframes: scene.keyframes }
        : {}),
      dossierCard,
      quoteCard,
      scenePreset,
      videoAudioVolume: resolveSceneVideoAudioVolume(scene.id, media.mediaType, effectsConfig?.audioDesign),
      overlay,
      narrative: scene.narrative || '',
    };
  });

  const offsetWords = offsetWhisperWords(rawWords, coverOffsetSeconds, fps);
  const spannedScenes = applyMultiSceneSpans(resolvedScenes, offsetWords);

  // Kumpulkan seluruh field OVERLAY ke bahan editor (0 silent drop, tersinkron waktu adegan aktual)
  const editorOverlayInputs: EditorOverlayInput[] = [];
  for (let i = 0; i < timedScenes.length; i++) {
    const rawScene = timedScenes[i];
    const preSpanScene = resolvedScenes[i];
    const postSpanScene = spannedScenes[i];
    const parsedOverlay = parseOverlayText(rawScene.text_overlay);
    if (!parsedOverlay || !preSpanScene || !postSpanScene) continue;

    let renderMode: EditorOverlayRenderMode = 'remotion-overlay';
    let upgradedReason: string | undefined;
    if (!postSpanScene.overlay) {
      renderMode = 'upgraded-to-preset';
      if (preSpanScene.isCover && activeHeroHook) {
        upgradedReason = `heroHook:${activeHeroHook.style}`;
      } else if (preSpanScene.dossierCard) {
        upgradedReason = 'dossierCard';
      } else if (preSpanScene.quoteCard) {
        upgradedReason = 'quoteCard';
      } else if (preSpanScene.scenePreset) {
        upgradedReason = `scenePreset:${preSpanScene.scenePreset.presetId}`;
      } else if (postSpanScene.absorbedBySceneId) {
        upgradedReason = `spannedBy:${postSpanScene.absorbedBySceneId}`;
      } else if (calloutSceneIds.has(rawScene.id.toUpperCase())) {
        upgradedReason = 'emphasisCallout';
      }
    }

    editorOverlayInputs.push({
      sceneId: rawScene.id,
      rawTextOverlay: String(rawScene.text_overlay),
      parsedOverlay,
      sceneStartSec: preSpanScene.start,
      sceneEndSec: preSpanScene.end,
      fps,
      renderMode,
      upgradedReason,
    });
  }
  const editorOverlays: EditorOverlayEntry[] = buildEditorOverlayEntries(editorOverlayInputs);
  const teksGambarWarnings = detectTeksGambarPromptGaps(rawStoryboard.scenes);

  const lastScene = spannedScenes[spannedScenes.length - 1];
  const totalDuration = lastScene ? lastScene.end : 0;
  const totalFrames = lastScene ? lastScene.endFrame : 1;
  const prefix = assetPrefix.replace(/\/+$/, '');

  const resolvedAudioDesign = resolveAudioDesign({
    audioDesign: effectsConfig?.audioDesign ?? null,
    audioIndex,
    scenes: spannedScenes,
    hasHeroHook: Boolean(activeHeroHook),
    fps,
  });

  // Resolusi Persistent Corner HUD (mapping fromSceneId -> startFrame)
  let resolvedCornerHud: ResolvedCornerHud | null = null;
  if (effectsConfig?.cornerHud && effectsConfig.cornerHud.enabled !== false) {
    const sceneStartMap = new Map<string, number>();
    for (const s of spannedScenes) {
      sceneStartMap.set(s.id.toUpperCase(), s.startFrame);
    }
    const resolvedMilestones = (effectsConfig.cornerHud.milestones ?? [])
      .map((m) => {
        const legacyM = m as unknown as { sceneId?: string; startSceneId?: string };
        const rawSceneId = String(m?.fromSceneId ?? legacyM?.sceneId ?? legacyM?.startSceneId ?? '').trim();
        if (!rawSceneId) return null;
        const startFrame = sceneStartMap.get(rawSceneId.toUpperCase());
        if (startFrame === undefined) return null;
        return {
          ...m,
          fromSceneId: rawSceneId,
          startFrame,
        };
      })
      .filter((m): m is NonNullable<typeof m> => m !== null)
      .sort((a, b) => a.startFrame - b.startFrame);

    if (resolvedMilestones.length > 0) {
      resolvedCornerHud = {
        enabled: true,
        style: effectsConfig.cornerHud.style ?? 'day-progress',
        accentColor: effectsConfig.cornerHud.accentColor ?? '#f59e0b',
        hideOnCover: effectsConfig.cornerHud.hideOnCover !== false,
        hideOnSceneIds: effectsConfig.cornerHud.hideOnSceneIds ?? [],
        milestones: resolvedMilestones,
      };
    }
  }

  const resolvedSubtitlePolicy = effectsConfig?.subtitlePolicy ?? null;
  const resolvedStyleProfile = effectsConfig?.styleProfile
    ? normalizeProjectStyleProfile(effectsConfig.styleProfile)
    : null;

  return {
    title: rawStoryboard.title || 'Storyboard Movie',
    aspectRatio,
    resolution,
    fps,
    totalDuration,
    totalFrames,
    audioFile: `${prefix}/${audioFileName}`,
    audioDurationSec: Number(audioDurationSec.toFixed(3)),
    coverOffsetSeconds,
    coverOffsetFrames,
    stats: {
      totalScenes: resolvedScenes.length,
      videoScenes,
      imageScenes,
      overlayCount,
      dossierCardCount,
      quoteCardCount,
      scenePresetCount,
    },
    heroHook: activeHeroHook,
    styleProfile: resolvedStyleProfile,
    cornerHud: resolvedCornerHud,
    subtitlePolicy: resolvedSubtitlePolicy,
    audioDesign:
      resolvedAudioDesign.bgm || resolvedAudioDesign.sfxCues.length > 0
        ? resolvedAudioDesign
        : null,
    editorOverlays,
    teksGambarWarnings,
    scenes: spannedScenes,
    words: offsetWords,
  };
};
