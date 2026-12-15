export type FrameRangeTuple = [number, number];

export interface ManifestLikeForModal {
  title?: string;
  fps?: number;
  totalFrames: number;
  audioFile?: string;
  scenes?: Array<Record<string, unknown>>;
  audioDesign?: Record<string, unknown> | null;
  [key: string]: unknown;
}

export interface ModalPayloadAssets {
  storyboardFiles: string[];
  audioLibraryFiles: string[];
}

export interface ModalJobSpecOptions {
  mode?: 'distributed' | 'single';
  chunks?: number;
  smoke?: boolean;
  frameRange?: FrameRangeTuple | null;
  showSubtitles?: boolean;
}

export interface ModalJobSpec {
  title: string;
  episodeSlug: string;
  fps: number;
  totalFrames: number;
  mode: 'distributed' | 'single';
  showSubtitles: boolean;
  frameRange: FrameRangeTuple | null;
  chunks: FrameRangeTuple[];
  outputFileName: string;
  assets: ModalPayloadAssets;
}

export const toSafeEpisodeSlug = (title: string | undefined): string => {
  return (
    (title || 'StoryboardMovie')
      .trim()
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'StoryboardMovie'
  );
};

/**
 * Membagi rentang frame [start..end] menjadi N chunk inklusif berurutan tanpa celah/tumpang tindih.
 */
export const computeFrameChunks = (
  totalFrames: number,
  requestedChunks: number,
  subRange?: FrameRangeTuple | null
): FrameRangeTuple[] => {
  if (!Number.isInteger(totalFrames) || totalFrames <= 0) {
    throw new Error(`totalFrames harus bilangan bulat > 0 (diterima: ${totalFrames}).`);
  }

  const startBound = subRange ? Math.max(0, subRange[0]) : 0;
  const endBound = subRange ? Math.min(totalFrames - 1, subRange[1]) : totalFrames - 1;
  if (startBound > endBound) {
    throw new Error(`frameRange tidak valid: [${startBound}, ${endBound}].`);
  }

  const span = endBound - startBound + 1;
  const chunkCount = Math.max(1, Math.min(span, Math.floor(requestedChunks || 1)));
  const baseSize = Math.floor(span / chunkCount);
  const remainder = span % chunkCount;

  const result: FrameRangeTuple[] = [];
  let cursor = startBound;
  for (let i = 0; i < chunkCount; i += 1) {
    const size = baseSize + (i < remainder ? 1 : 0);
    const chunkEnd = cursor + size - 1;
    result.push([cursor, chunkEnd]);
    cursor = chunkEnd + 1;
  }
  return result;
};

const collectPrefixedPathsRecursive = (
  node: unknown,
  storyboardSet: Set<string>,
  audioSet: Set<string>
): void => {
  if (typeof node === 'string') {
    const clean = node.trim().replace(/\\/g, '/').replace(/^\/+/, '');
    if (clean.startsWith('storyboard/')) {
      storyboardSet.add(clean.slice('storyboard/'.length));
    } else if (clean.startsWith('audio-library/')) {
      audioSet.add(clean.slice('audio-library/'.length));
    }
    return;
  }
  if (Array.isArray(node)) {
    for (const item of node) {
      collectPrefixedPathsRecursive(item, storyboardSet, audioSet);
    }
    return;
  }
  if (node && typeof node === 'object') {
    for (const val of Object.values(node as Record<string, unknown>)) {
      collectPrefixedPathsRecursive(val, storyboardSet, audioSet);
    }
  }
};

/**
 * Mengumpulkan seluruh path relatif storyboard/ & audio-library/ yang direferensikan manifest.
 */
export const collectModalPayloadAssets = (
  manifest: ManifestLikeForModal
): ModalPayloadAssets => {
  const storyboardSet = new Set<string>();
  const audioSet = new Set<string>();
  collectPrefixedPathsRecursive(manifest, storyboardSet, audioSet);

  return {
    storyboardFiles: Array.from(storyboardSet).sort(),
    audioLibraryFiles: Array.from(audioSet).sort(),
  };
};

export const buildModalJobSpec = (
  manifest: ManifestLikeForModal,
  options: ModalJobSpecOptions = {}
): ModalJobSpec => {
  const fps = manifest.fps || 30;
  const totalFrames = manifest.totalFrames;
  const mode = options.mode === 'single' ? 'single' : 'distributed';
  const isSmoke = Boolean(options.smoke);
  const effectiveRange: FrameRangeTuple | null = isSmoke
    ? [0, Math.min(totalFrames - 1, 449)]
    : options.frameRange ?? null;

  const chunkCount = mode === 'single' ? 1 : options.chunks ?? 12;
  const chunks = computeFrameChunks(totalFrames, chunkCount, effectiveRange);
  const episodeSlug = toSafeEpisodeSlug(manifest.title);
  const suffix = isSmoke
    ? '_smoke_15s'
    : effectiveRange
      ? `_${effectiveRange[0]}-${effectiveRange[1]}`
      : '';

  return {
    title: manifest.title || episodeSlug,
    episodeSlug,
    fps,
    totalFrames,
    mode,
    showSubtitles: options.showSubtitles !== false,
    frameRange: effectiveRange,
    chunks,
    outputFileName: `${episodeSlug}${suffix}.mp4`,
    assets: collectModalPayloadAssets(manifest),
  };
};

export interface ParsedModalCliArgs {
  sourceDir: string | null;
  dryRun: boolean;
  modalArgs: string[];
}

const MODAL_VALUE_FLAGS = new Set(['--mode', '--chunks', '--frames']);

/**
 * Mem-parse argumen CLI wrapper `npm run render:modal [path]`:
 * memisahkan `sourceDir` (argumen posisional / `--source`) dan menormalkan flag Modal (`--key=val` -> `--key val`).
 */
export const parseModalCliArgs = (argv: string[]): ParsedModalCliArgs => {
  let sourceDir: string | null = null;
  let dryRun = false;
  const modalArgs: string[] = [];

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token) continue;

    if (token === '--source') {
      if (argv[i + 1]) {
        sourceDir = argv[i + 1];
        i += 1;
      }
      continue;
    }
    if (token.startsWith('--source=')) {
      sourceDir = token.slice('--source='.length);
      continue;
    }

    if (token === '--dry-run') {
      dryRun = true;
      modalArgs.push(token);
      continue;
    }

    if (!token.startsWith('-') && sourceDir === null) {
      sourceDir = token;
      continue;
    }

    const eqIdx = token.indexOf('=');
    if (token.startsWith('--') && eqIdx > 2) {
      const flag = token.slice(0, eqIdx);
      const val = token.slice(eqIdx + 1);
      modalArgs.push(flag, val);
      continue;
    }

    modalArgs.push(token);
    if (MODAL_VALUE_FLAGS.has(token) && argv[i + 1]) {
      modalArgs.push(argv[i + 1]);
      i += 1;
    }
  }

  return { sourceDir, dryRun, modalArgs };
};
