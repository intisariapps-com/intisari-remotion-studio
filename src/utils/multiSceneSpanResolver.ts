import type {
  ResolvedStoryboardScene,
  SpannedMediaSlice,
  StoryboardWordTimestamp,
} from '../types/storyboard';

const LEAD_IN_FRAMES = 4;

const INDONESIAN_NUMBER_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\bempat ratus dua puluh\b/gi, '420'],
  [/\bseratus delapan puluh\b/gi, '180'],
  [/\bdua ratus\b/gi, '200'],
  [/\blima puluh\b/gi, '50'],
  [/\btiga puluh empat\b/gi, '34'],
  [/\btiga puluh\b/gi, '30'],
  [/\bdua puluh lima\b/gi, '25'],
  [/\bdua puluh enam\b/gi, '26'],
  [/\bdua puluh\b/gi, '20'],
  [/\bdelapan belas\b/gi, '18'],
  [/\blima belas\b/gi, '15'],
  [/\bsepuluh\b/gi, '10'],
  [/\bdelapan\b/gi, '8'],
  [/\btujuh\b/gi, '7'],
  [/\benam\b/gi, '6'],
  [/\blima\b/gi, '5'],
  [/\bempat\b/gi, '4'],
  [/\btiga\b/gi, '3'],
  [/\bdua\b/gi, '2'],
  [/\bsatu\b/gi, '1'],
];

const normalizePhraseText = (text: string): string => {
  let out = text.toLowerCase();
  for (const [pattern, digit] of INDONESIAN_NUMBER_REPLACEMENTS) {
    out = out.replace(pattern, digit);
  }
  return out;
};

const normalizeToken = (text: string): string =>
  text.toLowerCase().replace(/[^a-z0-9]/g, '');

const levenshteinDistance = (a: string, b: string): number => {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;
  const dp: number[] = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = i - 1;
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[b.length];
};

const tokensFuzzyMatch = (whisperTok: string, targetTok: string): boolean => {
  if (!whisperTok || !targetTok) return false;
  if (whisperTok === targetTok) return true;
  if (targetTok.length >= 4 && (whisperTok.startsWith(targetTok) || targetTok.startsWith(whisperTok))) {
    return true;
  }
  // Fuzzy Levenshtein distance <= 2 untuk kata >= 5 huruf (misal "jeriken" <-> "jerigan", "konter" <-> "kontor")
  if (targetTok.length >= 5 && whisperTok.length >= 5) {
    const maxDist = targetTok.length >= 6 ? 2 : 1;
    return levenshteinDistance(whisperTok, targetTok) <= maxDist;
  }
  return false;
};

export interface CueMatchResult {
  frame: number;
  matched: boolean;
  matchedWord?: string;
}

/**
 * Mencari posisi frame lokal (0..durationInFrames) dari kemunculan pertama `triggerKeyword`
 * di dalam daftar kata Whisper pada rentang `[spanStartFrame, spanEndFrame]`,
 * lengkap dengan normalisasi angka Indonesia->digit, fuzzy Levenshtein, dan lead-in -4 frame.
 */
export const matchWhisperCueLocalFrame = (
  words: StoryboardWordTimestamp[],
  spanStartFrame: number,
  spanEndFrame: number,
  triggerKeyword: string | undefined,
  fallbackLocalFrame: number
): CueMatchResult => {
  if (!triggerKeyword || !triggerKeyword.trim() || words.length === 0) {
    return { frame: fallbackLocalFrame, matched: false };
  }

  const normalizedKeyword = normalizePhraseText(triggerKeyword);
  const targetTokens = normalizedKeyword
    .split(/\s+/)
    .map(normalizeToken)
    .filter(Boolean);
  if (targetTokens.length === 0) {
    return { frame: fallbackLocalFrame, matched: false };
  }

  const spanWords = words.filter(
    (w) => w.endFrame >= spanStartFrame && w.startFrame <= spanEndFrame
  );
  if (spanWords.length === 0) {
    return { frame: fallbackLocalFrame, matched: false };
  }

  const normSpan = spanWords.map((w) => normalizeToken(normalizePhraseText(w.word)));

  // 1. Cari kecocokan urutan frasa penuh (exact atau fuzzy)
  for (let i = 0; i <= normSpan.length - targetTokens.length; i++) {
    let allMatch = true;
    for (let k = 0; k < targetTokens.length; k++) {
      if (!tokensFuzzyMatch(normSpan[i + k], targetTokens[k])) {
        allMatch = false;
        break;
      }
    }
    if (allMatch) {
      return {
        frame: Math.max(0, spanWords[i].startFrame - spanStartFrame - LEAD_IN_FRAMES),
        matched: true,
        matchedWord: spanWords[i].word,
      };
    }
  }

  // 2. Fallback: cocokkan token terpanjang / angka spesifik
  const prioritizedTokens = [...targetTokens].sort((a, b) => {
    const aNum = /^\d+$/.test(a) ? 10 : a.length;
    const bNum = /^\d+$/.test(b) ? 10 : b.length;
    return bNum - aNum;
  });
  const primary = prioritizedTokens[0];
  if (primary && (/^\d+$/.test(primary) || primary.length >= 4)) {
    const idx = normSpan.findIndex((t) => tokensFuzzyMatch(t, primary));
    if (idx !== -1) {
      return {
        frame: Math.max(0, spanWords[idx].startFrame - spanStartFrame - LEAD_IN_FRAMES),
        matched: true,
        matchedWord: spanWords[idx].word,
      };
    }
  }

  return { frame: fallbackLocalFrame, matched: false };
};

export const findWhisperCueLocalFrame = (
  words: StoryboardWordTimestamp[],
  spanStartFrame: number,
  spanEndFrame: number,
  triggerKeyword: string | undefined,
  fallbackLocalFrame: number
): number =>
  matchWhisperCueLocalFrame(words, spanStartFrame, spanEndFrame, triggerKeyword, fallbackLocalFrame)
    .frame;

/**
 * Menerapkan Multi-Scene Spanning (`endSceneId`) & Whisper Narrative Cue Sync (`triggerKeyword` -> `revealFrame`)
 * pada seluruh adegan hasil resolusi manifest.
 */
export const applyMultiSceneSpans = (
  scenes: ResolvedStoryboardScene[],
  words: StoryboardWordTimestamp[]
): ResolvedStoryboardScene[] => {
  const result = scenes.map((s) => ({ ...s }));
  const idToIndex = new Map<string, number>();
  result.forEach((s, idx) => idToIndex.set(s.id.toUpperCase(), idx));

  for (let i = 0; i < result.length; i++) {
    const scene = result[i];
    if (scene.absorbedBySceneId) continue;

    const endSceneId =
      scene.dossierCard?.endSceneId ||
      scene.quoteCard?.endSceneId ||
      scene.scenePreset?.endSceneId;

    // 1. Jika punya endSceneId valid -> gabungkan rentang adegan & kumpulkan gambar ke spannedMedia[]
    if (endSceneId) {
      const endIdx = idToIndex.get(endSceneId.toUpperCase());
      if (endIdx !== undefined && endIdx > i) {
        const spannedMedia: SpannedMediaSlice[] = [];
        const baseStartFrame = scene.startFrame;

        for (let k = i; k <= endIdx; k++) {
          const sliceScene = result[k];
          spannedMedia.push({
            sceneId: sliceScene.id,
            assetPath: sliceScene.assetPath,
            startLocalFrame: Math.max(0, sliceScene.startFrame - baseStartFrame),
            endLocalFrame: Math.max(1, sliceScene.endFrame - baseStartFrame),
          });
          if (k > i) {
            result[k] = {
              ...sliceScene,
              absorbedBySceneId: scene.id,
              overlay: null,
              dossierCard: null,
              quoteCard: null,
              scenePreset: null,
            };
          }
        }

        const lastSlice = result[endIdx];
        scene.end = lastSlice.end;
        scene.endFrame = lastSlice.endFrame;
        scene.duration = Number((scene.end - scene.start).toFixed(3));
        scene.durationInFrames = Math.max(1, scene.endFrame - scene.startFrame);
        scene.spannedMedia = spannedMedia;
      }
    }

    // 2. Sinkronisasi triggerKeyword -> revealFrame terhadap Whisper (dengan guard monotonik)
    const totalDur = Math.max(1, scene.durationInFrames);

    if (scene.dossierCard) {
      let prevFrame = -12;
      const bullets = scene.dossierCard.bullets.map((b, idx) => {
        const fallback = Math.round(
          Math.min(
            totalDur * 0.72,
            14 + idx * Math.max(14, Math.floor((totalDur * 0.58) / Math.max(1, scene.dossierCard!.bullets.length)))
          )
        );
        const rawFrame =
          typeof b.revealFrame === 'number'
            ? b.revealFrame
            : findWhisperCueLocalFrame(words, scene.startFrame, scene.endFrame, b.triggerKeyword, fallback);
        const revealFrame = Math.min(totalDur - 15, Math.max(prevFrame + 12, rawFrame));
        prevFrame = revealFrame;
        return { ...b, revealFrame };
      });
      const pillFallback = Math.min(totalDur - 12, prevFrame + 18);
      const rawPill =
        typeof scene.dossierCard.bottomPillRevealFrame === 'number'
          ? scene.dossierCard.bottomPillRevealFrame
          : findWhisperCueLocalFrame(
              words,
              scene.startFrame,
              scene.endFrame,
              scene.dossierCard.bottomPillTriggerKeyword,
              Math.max(18, pillFallback)
            );
      const bottomPillRevealFrame = Math.min(totalDur - 10, Math.max(prevFrame + 12, rawPill));

      scene.dossierCard = {
        ...scene.dossierCard,
        bullets,
        bottomPillRevealFrame,
      };
    }

    if (scene.scenePreset?.props) {
      const props = { ...scene.scenePreset.props } as Record<string, any>;

      if (Array.isArray(props.bullets)) {
        let prevBulletFrame = -12;
        props.bullets = props.bullets.map((b: any, idx: number) => {
          const fallback = Math.round(
            Math.min(
              totalDur * 0.72,
              14 + idx * Math.max(14, Math.floor((totalDur * 0.58) / Math.max(1, props.bullets.length)))
            )
          );
          const rawFrame =
            typeof b.revealFrame === 'number'
              ? b.revealFrame
              : findWhisperCueLocalFrame(words, scene.startFrame, scene.endFrame, b.triggerKeyword, fallback);
          const revealFrame = Math.min(totalDur - 15, Math.max(prevBulletFrame + 12, rawFrame));
          prevBulletFrame = revealFrame;
          return { ...b, revealFrame };
        });
        const pillFallback = Math.min(totalDur - 12, prevBulletFrame + 18);
        const rawPill =
          typeof props.bottomPillRevealFrame === 'number'
            ? props.bottomPillRevealFrame
            : findWhisperCueLocalFrame(
                words,
                scene.startFrame,
                scene.endFrame,
                props.bottomPillTriggerKeyword,
                Math.max(18, pillFallback)
              );
        props.bottomPillRevealFrame = Math.min(totalDur - 10, Math.max(prevBulletFrame + 12, rawPill));
      }

      if (Array.isArray(props.cards)) {
        let prevCardFrame = -12;
        props.cards = props.cards.map((card: any, idx: number) => {
          const fallback = Math.round(
            12 + idx * Math.max(18, Math.floor((totalDur * 0.55) / Math.max(1, props.cards.length)))
          );
          const rawFrame =
            typeof card.revealFrame === 'number'
              ? card.revealFrame
              : findWhisperCueLocalFrame(words, scene.startFrame, scene.endFrame, card.triggerKeyword, fallback);
          const revealFrame = Math.min(totalDur - 24, Math.max(prevCardFrame + 12, rawFrame));
          prevCardFrame = revealFrame;
          return { ...card, revealFrame };
        });
      }
      if (props.dismissedCard && typeof props.dismissedCard === 'object') {
        const fallbackDismiss = Math.round(totalDur * 0.62);
        const revealFrame =
          typeof props.dismissedCard.revealFrame === 'number'
            ? props.dismissedCard.revealFrame
            : findWhisperCueLocalFrame(
                words,
                scene.startFrame,
                scene.endFrame,
                props.dismissedCard.triggerKeyword,
                fallbackDismiss
              );
        props.dismissedCard = { ...props.dismissedCard, revealFrame };
      }

      for (const arrayKey of ['nodes', 'milestones', 'messages', 'items', 'bars', 'stages', 'deductions', 'steps']) {
        if (Array.isArray(props[arrayKey])) {
          const list = props[arrayKey] as any[];
          let prevItemFrame = -12;
          props[arrayKey] = list.map((item: any, idx: number) => {
            const fallback = Math.round((idx / Math.max(1, list.length)) * totalDur * 0.8);
            const rawFrame =
              typeof item.revealFrame === 'number'
                ? item.revealFrame
                : findWhisperCueLocalFrame(words, scene.startFrame, scene.endFrame, item.triggerKeyword, fallback);
            const revealFrame = Math.min(totalDur - 15, Math.max(prevItemFrame + 12, rawFrame));
            prevItemFrame = revealFrame;
            return { ...item, revealFrame };
          });
        }
      }

      scene.scenePreset = {
        ...scene.scenePreset,
        props,
      };
    }
  }

  return result;
};

/**
 * Menghasilkan laporan diagnostik kecocokan semua triggerKeyword terhadap Whisper
 * untuk ditampilkan oleh `scripts/prepare_storyboard.mjs`.
 */
export const buildCueSyncReport = (
  scenes: ResolvedStoryboardScene[],
  words: StoryboardWordTimestamp[]
): { total: number; matched: number; fallbacks: string[] } => {
  let total = 0;
  let matched = 0;
  const fallbacks: string[] = [];

  const check = (scene: ResolvedStoryboardScene, kw: string | undefined, label: string) => {
    if (!kw) return;
    total += 1;
    const res = matchWhisperCueLocalFrame(words, scene.startFrame, scene.endFrame, kw, -1);
    if (res.matched) {
      matched += 1;
    } else {
      fallbacks.push(`${scene.id} [${label}] "${kw}"`);
    }
  };

  for (const s of scenes) {
    if (s.absorbedBySceneId) continue;
    if (s.dossierCard) {
      s.dossierCard.bullets.forEach((b, i) => check(s, b.triggerKeyword, `bullet#${i + 1}`));
      check(s, s.dossierCard.bottomPillTriggerKeyword, 'bottomPill');
    }
    if (s.scenePreset?.props) {
      const p = s.scenePreset.props as Record<string, any>;
      if (Array.isArray(p.bullets)) {
        p.bullets.forEach((b: any, i: number) => check(s, b.triggerKeyword, `bullet#${i + 1}`));
        check(s, p.bottomPillTriggerKeyword, 'bottomPill');
      }
      if (Array.isArray(p.cards)) {
        p.cards.forEach((c: any, i: number) => check(s, c.triggerKeyword, `card#${i + 1}`));
      }
      if (p.dismissedCard?.triggerKeyword) {
        check(s, p.dismissedCard.triggerKeyword, 'dismissedCard');
      }
      for (const arrayKey of ['nodes', 'milestones', 'messages', 'items', 'bars', 'stages', 'deductions', 'steps']) {
        if (Array.isArray(p[arrayKey])) {
          p[arrayKey].forEach((entry: any, i: number) =>
            check(s, entry.triggerKeyword, `${arrayKey.slice(0, -1)}#${i + 1}`)
          );
        }
      }
    }
  }

  return { total, matched, fallbacks };
};
