import crypto from 'node:crypto';

export const DEFAULT_LOCAL_CHUNK_SIZE = 3000;
export const AUTO_CHUNK_THRESHOLD_FRAMES = 6000;

export interface LocalFrameChunk {
  index: number;
  startFrame: number;
  endFrame: number;
  frameCount: number;
  fileName: string;
}

export interface LocalChunkPlanMeta {
  manifestHash: string;
  totalFrames: number;
  chunkSize: number;
  showSubtitles: boolean;
}

export interface ShouldUseLocalChunksOptions {
  noChunks?: boolean;
  isSmoke?: boolean;
  isAnimated?: boolean;
  hasExplicitFrameRange?: boolean;
  thresholdFrames?: number;
}

/**
 * Menentukan jumlah tab Chromium (`concurrency`) yang aman agar RAM 16 GB tidak menyentuh 90%+ / OOM.
 */
export const computeSafeLocalConcurrency = (
  totalRamGb: number,
  cpuCores: number,
  override?: number | null
): number => {
  if (typeof override === 'number' && Number.isFinite(override) && override >= 1) {
    return Math.floor(override);
  }
  const safeCores = Math.max(1, Math.floor(cpuCores || 4));
  const safeRam = Number.isFinite(totalRamGb) && totalRamGb > 0 ? totalRamGb : 16;

  if (safeRam <= 10) return Math.min(2, safeCores);
  if (safeRam <= 16.5) return Math.min(3, safeCores);
  if (safeRam <= 24.5) return Math.min(4, safeCores);
  return Math.min(6, Math.max(4, Math.floor(safeCores / 2)));
};

/**
 * Menentukan apakah render lokal otomatis dipecah menjadi Sequential Chunks.
 */
export const shouldUseLocalChunks = (
  totalFrames: number,
  options: ShouldUseLocalChunksOptions = {}
): boolean => {
  if (options.noChunks || options.isSmoke || options.isAnimated || options.hasExplicitFrameRange) {
    return false;
  }
  const threshold = options.thresholdFrames ?? AUTO_CHUNK_THRESHOLD_FRAMES;
  return totalFrames > threshold;
};

/**
 * Membagi rentang `0..totalFrames-1` menjadi chunk berurutan tanpa celah atau tumpang tindih.
 */
export const planLocalSequentialChunks = (
  totalFrames: number,
  chunkSize = DEFAULT_LOCAL_CHUNK_SIZE
): LocalFrameChunk[] => {
  const safeTotal = Math.max(1, Math.floor(totalFrames));
  const safeSize = Math.max(300, Math.floor(chunkSize || DEFAULT_LOCAL_CHUNK_SIZE));
  const chunks: LocalFrameChunk[] = [];

  let cursor = 0;
  let index = 0;
  while (cursor < safeTotal) {
    const endFrame = Math.min(safeTotal - 1, cursor + safeSize - 1);
    chunks.push({
      index,
      startFrame: cursor,
      endFrame,
      frameCount: endFrame - cursor + 1,
      fileName: `chunk_${String(index).padStart(3, '0')}.mp4`,
    });
    cursor = endFrame + 1;
    index += 1;
  }
  return chunks;
};

/**
 * Membuat fingerprint SHA-256 pendek dari manifest + opsi subtitle untuk memvalidasi Auto-Resume.
 */
export const computeManifestFingerprint = (
  manifestRawText: string,
  showSubtitles: boolean
): string => {
  return crypto
    .createHash('sha256')
    .update(manifestRawText)
    .update(`|sub=${showSubtitles ? '1' : '0'}`)
    .digest('hex')
    .slice(0, 16);
};

/**
 * Memastikan folder chunk lama hanya di-resume jika fingerprint manifest, totalFrames, chunkSize,
 * dan showSubtitles 100% cocok (mencegah penggabungan chunk basi dengan manifest baru).
 */
export const canReuseLocalChunkPlan = (
  savedPlan: Partial<LocalChunkPlanMeta> | null | undefined,
  currentPlan: LocalChunkPlanMeta
): boolean => {
  if (!savedPlan || typeof savedPlan !== 'object') {
    return false;
  }
  return (
    savedPlan.manifestHash === currentPlan.manifestHash &&
    savedPlan.totalFrames === currentPlan.totalFrames &&
    savedPlan.chunkSize === currentPlan.chunkSize &&
    savedPlan.showSubtitles === currentPlan.showSubtitles
  );
};
