import type {
  HeroHookConfig,
  ResolvedCornerHud,
  ResolvedStoryboardScene,
  StoryboardWordTimestamp,
  SubtitlePolicyConfig,
} from '../types/storyboard';

export interface SceneForegroundWindow {
  delayFrames: number;
  foregroundDuration: number;
  showForeground: boolean;
}

/**
 * Menghitung frame akhir efektif HeroHook (0 jika tidak aktif / style='none').
 */
export const getHeroHookEndFrame = (
  heroHook: Pick<HeroHookConfig, 'style' | 'durationInFrames'> | null | undefined,
  totalFrames: number
): number => {
  if (!heroHook || heroHook.style === 'none') {
    return 0;
  }
  const rawDur = heroHook.durationInFrames ?? 145;
  return Math.max(0, Math.min(totalFrames, rawDur));
};

/**
 * Menentukan jendela aman kemunculan foreground (preset/dossier/quote/overlay) pada adegan
 * agar tidak bertabrakan dengan HeroHook dan tidak tampil terpotong < 36 frames (1,2 detik).
 */
export const resolveSceneForegroundWindow = (
  scene: Pick<ResolvedStoryboardScene, 'startFrame' | 'endFrame' | 'durationInFrames'>,
  heroHookEndFrame: number,
  minForegroundFrames = 36
): SceneForegroundWindow => {
  const safeDur = Math.max(1, scene.durationInFrames);
  if (heroHookEndFrame <= scene.startFrame) {
    return {
      delayFrames: 0,
      foregroundDuration: safeDur,
      showForeground: true,
    };
  }
  const delayFrames = Math.min(safeDur, Math.max(0, heroHookEndFrame - scene.startFrame));
  const foregroundDuration = Math.max(0, safeDur - delayFrames);
  return {
    delayFrames,
    foregroundDuration,
    showForeground: foregroundDuration >= minForegroundFrames,
  };
};

const WORDS_PER_CHUNK = 7;

const EMPHASIS_KEYWORDS = [
  'kritis',
  'bahaya',
  'dilarang',
  'aturan',
  'darurat',
  'padam',
  'total',
  'habis',
  'kosong',
  'membunuh',
  'karbon',
  'monoksida',
  'penyelamat',
  'dilema',
  'berhenti',
];

const NUMBER_OR_UNIT_REGEX =
  /(?:rp\s?\d|\d+[\.,]?\d*\s?(?:%|°c|liter|kg|km|meter|hari|jam|menit|ribu|juta|batang|pak|orang)?|\?)/i;

/**
 * Menentukan apakah Corner HUD pojok kanan-atas harus disembunyikan pada adegan tertentu
 * untuk mencegah tabrakan visual (COVER / SplitQuote ber-dayCounter / daftar hideOnSceneIds).
 */
export const shouldHideCornerHud = (
  scene:
    | Pick<ResolvedStoryboardScene, 'id' | 'isCover' | 'dossierCard' | 'quoteCard' | 'scenePreset' | 'overlay'>
    | null
    | undefined,
  cornerHud: ResolvedCornerHud | null | undefined,
  isHeroHookActive = false
): boolean => {
  if (isHeroHookActive) {
    return true;
  }
  if (!cornerHud || !cornerHud.enabled || cornerHud.milestones.length === 0) {
    return true;
  }
  if (!scene) return false;
  if (cornerHud.hideOnCover && scene.isCover) {
    return true;
  }
  if (scene.dossierCard || scene.quoteCard || scene.scenePreset) {
    return true;
  }
  if (
    scene.overlay &&
    (scene.overlay.position === 'center' ||
      Boolean(scene.overlay.variant && scene.overlay.variant.startsWith('center-')))
  ) {
    return true;
  }
  const hiddenSet = new Set(cornerHud.hideOnSceneIds.map((id) => id.toUpperCase()));
  return hiddenSet.has(scene.id.toUpperCase());
};

/**
 * Menentukan apakah sebuah kata pantas mendapat sorotan warna penekanan (angka, tanda tanya, kata kunci, atau frasa).
 */
export const isWordEmphasized = (
  word: string,
  highlightPhrases: string[] = []
): boolean => {
  const clean = word.trim();
  if (!clean) return false;

  if (NUMBER_OR_UNIT_REGEX.test(clean)) {
    return true;
  }

  const lower = clean.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (EMPHASIS_KEYWORDS.some((kw) => lower === kw || lower.startsWith(kw))) {
    return true;
  }

  for (const phrase of highlightPhrases) {
    const tokens = phrase
      .toLowerCase()
      .split(/\s+/)
      .map((t) => t.replace(/[^a-z0-9]/g, ''))
      .filter((t) => t.length >= 3);
    if (tokens.includes(lower)) {
      return true;
    }
  }

  return false;
};

export interface SelectSubtitleChunkOptions {
  words: StoryboardWordTimestamp[];
  scenes: ResolvedStoryboardScene[];
  frame: number;
  policy?: SubtitlePolicyConfig | null;
}

export interface ActiveSubtitleChunkResult {
  chunk: StoryboardWordTimestamp[];
  startIdx: number;
  activeWordIdx: number;
  isEmphasisMode: boolean;
  highlightPhrases: string[];
  accentColor?: string;
}

/**
 * Memilih chunk subtitle yang sedang aktif pada frame tertentu dengan mematuhi `subtitlePolicy`:
 * - 'off': selalu null
 * - 'all' (default): tampil penuh (kompatibel mundur)
 * - 'emphasis-only': auto-suppress di COVER/Dossier/Quote, dan hanya tampil jika chunk memiliki penekanan.
 */
export const selectActiveSubtitleChunk = ({
  words,
  scenes,
  frame,
  policy,
}: SelectSubtitleChunkOptions): ActiveSubtitleChunkResult | null => {
  if (words.length === 0) return null;

  const mode = policy?.mode ?? 'all';
  if (mode === 'off') return null;

  const activeWordIdx = words.findIndex(
    (w) => frame >= w.startFrame && frame <= w.endFrame + 2
  );
  if (activeWordIdx === -1) return null;

  const chunkIndex = Math.floor(activeWordIdx / WORDS_PER_CHUNK);
  const startIdx = chunkIndex * WORDS_PER_CHUNK;
  const chunk = words.slice(startIdx, startIdx + WORDS_PER_CHUNK);
  const highlightPhrases = policy?.highlightPhrases ?? [];

  if (mode === 'all') {
    return {
      chunk,
      startIdx,
      activeWordIdx,
      isEmphasisMode: false,
      highlightPhrases,
      accentColor: policy?.accentColor,
    };
  }

  // Mode 'emphasis-only': temukan adegan aktif untuk auto-suppress & whitelist adegan
  const activeScene = scenes.find(
    (s) => frame >= s.startFrame && frame < s.endFrame
  );

  if (activeScene) {
    if (
      activeScene.isCover ||
      activeScene.dossierCard ||
      activeScene.quoteCard ||
      activeScene.scenePreset
    ) {
      return null;
    }
  }

  const emphasisSceneSet = new Set(
    (policy?.emphasisSceneIds ?? []).map((id) => id.toUpperCase())
  );
  const isExplicitScene = Boolean(
    activeScene && emphasisSceneSet.has(activeScene.id.toUpperCase())
  );

  const chunkTextLower = chunk.map((w) => w.word).join(' ').toLowerCase();
  const hasExplicitPhrase = highlightPhrases.some(
    (p) => p.trim().length > 0 && chunkTextLower.includes(p.trim().toLowerCase())
  );

  const autoDetect = policy?.autoDetect !== false;
  const hasAutoEmphasis =
    autoDetect && chunk.some((w) => isWordEmphasized(w.word, highlightPhrases));

  if (!isExplicitScene && !hasExplicitPhrase && !hasAutoEmphasis) {
    return null;
  }

  return {
    chunk,
    startIdx,
    activeWordIdx,
    isEmphasisMode: true,
    highlightPhrases,
    accentColor: policy?.accentColor,
  };
};
