import type {
  EditorOverlayEntry,
  EditorOverlayRenderMode,
  ParsedOverlay,
  RawStoryboardScene,
  ResolvedStoryboardScene,
  TeksGambarWarning,
} from '../types/storyboard';

export interface EditorOverlayInput {
  sceneId: string;
  rawTextOverlay: string;
  parsedOverlay: ParsedOverlay;
  sceneStartSec: number;
  sceneEndSec: number;
  fps: number;
  renderMode: EditorOverlayRenderMode;
  upgradedReason?: string;
}

/**
 * Mengekstrak label inti dari entri `TEKS_GAMBAR: ...` atau `TEKS_GAMBAR | ...`.
 */
export const parseTeksGambarText = (rawOverlay: string | null | undefined): string | null => {
  if (!rawOverlay) return null;
  const trimmed = rawOverlay.trim();
  const match = trimmed.match(/^TEKS_GAMBAR\s*[:|]\s*/i);
  if (!match) return null;
  const body = trimmed.slice(match[0].length).trim();
  const parenMatch = body.match(/\(([^)]+)\)\s*$/);
  const rawText = parenMatch ? body.slice(0, parenMatch.index).trim() : body;
  const cleanText = rawText.replace(/^['"]+|['"]+$/g, '').trim();
  return cleanText || null;
};

/**
 * Membangun daftar entri overlay editor yang 100% tersinkronisasi ke batas waktu aktual
 * adegan (hasil Whisper + Cover Offset), menjepit durasi agar tidak melewati akhir adegan.
 */
export const buildEditorOverlayEntries = (
  inputs: EditorOverlayInput[]
): EditorOverlayEntry[] => {
  return inputs.map((item) => {
    const fps = item.fps || 30;
    const startSec = Number(Math.max(0, item.sceneStartSec).toFixed(3));
    const maxEndSec = Math.max(startSec + 0.1, item.sceneEndSec);
    const desiredEndSec =
      item.parsedOverlay.durationSec && item.parsedOverlay.durationSec > 0
        ? startSec + item.parsedOverlay.durationSec
        : maxEndSec;
    const endSec = Number(Math.min(maxEndSec, Math.max(startSec + 0.1, desiredEndSec)).toFixed(3));
    const durationSec = Number((endSec - startSec).toFixed(3));
    const startFrame = Math.round(startSec * fps);
    const endFrame = Math.max(startFrame + 1, Math.round(endSec * fps));

    return {
      sceneId: item.sceneId,
      rawTextOverlay: item.rawTextOverlay,
      text: item.parsedOverlay.text,
      position: item.parsedOverlay.position,
      startSec,
      endSec,
      durationSec,
      startFrame,
      endFrame,
      renderMode: item.renderMode,
      ...(item.upgradedReason ? { upgradedReason: item.upgradedReason } : {}),
    };
  });
};

const formatSrtTimestamp = (seconds: number): string => {
  const clampedMs = Math.max(0, Math.round(seconds * 1000));
  const ms = clampedMs % 1000;
  const totalSec = Math.floor(clampedMs / 1000);
  const sec = totalSec % 60;
  const totalMin = Math.floor(totalSec / 60);
  const min = totalMin % 60;
  const hr = Math.floor(totalMin / 60);

  return `${String(hr).padStart(2, '0')}:${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
};

/**
 * Memformat daftar entri overlay editor menjadi konten file `.srt` standar
 * yang siap diimpor ke CapCut, Premiere, atau editor eksternal.
 */
export const formatEditorOverlaysSrt = (entries: EditorOverlayEntry[]): string => {
  if (entries.length === 0) return '';
  return entries
    .map(
      (entry, idx) =>
        `${idx + 1}\n${formatSrtTimestamp(entry.startSec)} --> ${formatSrtTimestamp(entry.endSec)}\n${entry.text}`
    )
    .join('\n\n')
    .concat('\n');
};

/**
 * Mengaudit adegan berawalan `TEKS_GAMBAR:` terhadap `image_prompt` untuk mendeteksi
 * teks penting yang berisiko hilang jika tidak ditulis eksplisit di prompt gambar.
 */
export const detectTeksGambarPromptGaps = (
  rawScenes: Array<Pick<RawStoryboardScene, 'id' | 'text_overlay' | 'image_prompt'>>
): TeksGambarWarning[] => {
  const warnings: TeksGambarWarning[] = [];

  for (const scene of rawScenes) {
    const expectedText = parseTeksGambarText(scene.text_overlay);
    if (!expectedText) continue;

    const promptLower = (scene.image_prompt || '').toLowerCase();
    const tokens = expectedText
      .toLowerCase()
      .split(/\s+/)
      .map((t) => t.replace(/[^a-z0-9]/g, ''))
      .filter((t) => t.length >= 2 && t !== 'vs');

    const isMatched =
      promptLower.includes(expectedText.toLowerCase()) ||
      (tokens.length > 0 && tokens.every((tok) => promptLower.includes(tok)));

    if (!isMatched) {
      warnings.push({
        sceneId: scene.id,
        rawTextOverlay: String(scene.text_overlay),
        expectedText,
        reason: 'Teks TEKS_GAMBAR belum tertulis eksplisit di image_prompt',
      });
    }
  }

  return warnings;
};

/**
 * Menggabungkan entri gap `TEKS_GAMBAR:` ke daftar overlay editor dengan batas waktu
 * adegan aktual ketika flag `--include-teks-gambar-gaps` diaktifkan.
 */
export const mergeTeksGambarGapOverlays = (
  editorOverlays: EditorOverlayEntry[],
  gapWarnings: TeksGambarWarning[],
  scenes: Array<Pick<ResolvedStoryboardScene, 'id' | 'start' | 'end'>>,
  fps: number
): EditorOverlayEntry[] => {
  if (gapWarnings.length === 0) return editorOverlays;

  const sceneBoundsById = new Map<string, Pick<ResolvedStoryboardScene, 'id' | 'start' | 'end'>>();
  for (const s of scenes) {
    sceneBoundsById.set(s.id.toUpperCase(), s);
  }

  const gapInputs: EditorOverlayInput[] = [];
  for (const w of gapWarnings) {
    const matchedScene = sceneBoundsById.get(w.sceneId.toUpperCase());
    if (!matchedScene) continue;
    gapInputs.push({
      sceneId: w.sceneId,
      rawTextOverlay: w.rawTextOverlay,
      parsedOverlay: {
        text: w.expectedText,
        position: 'top-center',
        durationSec: null,
      },
      sceneStartSec: matchedScene.start,
      sceneEndSec: matchedScene.end,
      fps,
      renderMode: 'remotion-overlay',
      upgradedReason: 'teksGambarGapFallback',
    });
  }

  const gapEntries = buildEditorOverlayEntries(gapInputs);
  return [...editorOverlays, ...gapEntries].sort((a, b) => a.startFrame - b.startFrame);
};
