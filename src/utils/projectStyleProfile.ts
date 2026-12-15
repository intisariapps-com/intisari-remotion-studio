import type {
  PacingProfile,
  ProjectStyleProfileConfig,
  ResolvedProjectStyleProfile,
  VisualSignature,
} from '../types/storyboard';

export const VALID_VISUAL_SIGNATURES: readonly VisualSignature[] = [
  'editorial-clean',
  'fullbleed-scrim',
  'tilted-storycard',
] as const;

export const VALID_PACING_PROFILES: readonly PacingProfile[] = [
  'cinematic-breath',
  'balanced-explainer',
  'high-retention-pulse',
] as const;

export const normalizeVisualSignature = (
  raw?: unknown,
  fallback: VisualSignature = 'editorial-clean'
): VisualSignature => {
  if (raw === 'editorial-clean' || raw === 'fullbleed-scrim' || raw === 'tilted-storycard') {
    return raw;
  }
  return fallback;
};

export const normalizePacingProfile = (
  raw?: unknown,
  fallback: PacingProfile = 'balanced-explainer'
): PacingProfile => {
  if (raw === 'cinematic-breath' || raw === 'balanced-explainer' || raw === 'high-retention-pulse') {
    return raw;
  }
  return fallback;
};

/**
 * Menormalisasi konfigurasi `styleProfile` di awal episode/proyek agar seluruh preset
 * mewarisi identitas visual dan ritme yang konsisten serta 100% aman dari nilai invalid.
 */
export const normalizeProjectStyleProfile = (
  raw?: ProjectStyleProfileConfig | null
): ResolvedProjectStyleProfile => {
  const visualSignature = normalizeVisualSignature(raw?.visualSignature, 'editorial-clean');
  const pacingProfile = normalizePacingProfile(raw?.pacingProfile, 'balanced-explainer');
  const defaultMediaSide = raw?.defaultMediaSide === 'left' ? 'left' : 'right';
  const defaultParticles =
    raw?.defaultParticles === 'snow' ||
    raw?.defaultParticles === 'dust' ||
    raw?.defaultParticles === 'embers' ||
    raw?.defaultParticles === 'none'
      ? raw.defaultParticles
      : visualSignature === 'editorial-clean'
        ? 'none'
        : 'dust';
  const accentColor =
    typeof raw?.accentColor === 'string' && raw.accentColor.trim().length > 0
      ? raw.accentColor.trim()
      : '#38bdf8';

  return {
    visualSignature,
    pacingProfile,
    defaultMediaSide,
    defaultParticles,
    accentColor,
  };
};

/**
 * Menentukan `visualSignature` efektif bagi sebuah preset:
 * prioritas: (1) override eksplisit di props preset -> (2) styleProfile proyek -> (3) fallback preset.
 */
export const resolvePresetVisualSignature = (
  sceneOverride?: unknown,
  projectProfile?: ResolvedProjectStyleProfile | null,
  fallback: VisualSignature = 'editorial-clean'
): VisualSignature => {
  if (
    sceneOverride === 'editorial-clean' ||
    sceneOverride === 'fullbleed-scrim' ||
    sceneOverride === 'tilted-storycard'
  ) {
    return sceneOverride;
  }
  if (projectProfile?.visualSignature) {
    return normalizeVisualSignature(projectProfile.visualSignature, fallback);
  }
  return fallback;
};
