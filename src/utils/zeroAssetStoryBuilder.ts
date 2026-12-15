/**
 * Zero-Asset Story Builder (`/new-story` v2 — terinspirasi `OpenMontage`).
 * Mengonversi naskah teks mentah + rasio aspek (`9:16` atau `16:9`) menjadi paket
 * `RawStoryboardJson`, `whisperTranscript`, dan `StoryboardEffectsConfig` terhubung 37 preset
 * dengan aturan Zero Consecutive Same Preset, 0 fallback Whisper Cue Sync, dan Built-in SFX.
 */
import type {
  RawStoryboardJson,
  RawStoryboardScene,
  RawWhisperWord,
  ScenePresetConfig,
  StoryboardEffectsConfig,
} from '../types/storyboard';

export interface ZeroAssetEpisodeInput {
  title: string;
  scriptText: string;
  aspectRatio?: '9:16' | '16:9';
  audioFileName?: string;
  coverDurationSec?: number;
  wordsPerMinute?: number;
  customWords?: RawWhisperWord[];
}

export interface ZeroAssetEpisodePlan {
  rawStoryboard: RawStoryboardJson;
  whisperTranscript: {
    duration: number;
    words: RawWhisperWord[];
  };
  effectsConfig: StoryboardEffectsConfig;
}

const ACCENT_CYCLE = ['#38bdf8', '#f59e0b', '#22c55e', '#a855f7', '#fb7185'];

const sanitizeToken = (w: string): string =>
  w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');

const pickKeywordFromWords = (words: RawWhisperWord[], preferIndex: number): string => {
  const candidates = words
    .map((w) => sanitizeToken(w.word))
    .filter((tok) => tok.length >= 4 || /^\d+$/.test(tok));
  if (candidates.length === 0) {
    return sanitizeToken(words[0]?.word ?? 'video') || 'video';
  }
  const idx = Math.min(candidates.length - 1, Math.max(0, preferIndex));
  return candidates[idx];
};

const extractTwoKeywords = (words: RawWhisperWord[]): [string, string] => {
  const clean = words
    .map((w) => sanitizeToken(w.word))
    .filter((tok) => tok.length >= 4 || /^\d+$/.test(tok));
  if (clean.length === 0) return ['narasi', 'video'];
  if (clean.length === 1) return [clean[0], clean[0]];
  const firstIdx = Math.min(clean.length - 2, Math.max(0, Math.floor(clean.length * 0.25)));
  const secondIdx = Math.min(clean.length - 1, Math.max(firstIdx + 1, Math.floor(clean.length * 0.72)));
  return [clean[firstIdx], clean[secondIdx]];
};

const splitParagraphs = (scriptText: string): string[] => {
  const byBlank = scriptText
    .split(/\r?\n\s*\r?\n+/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  if (byBlank.length >= 2) return byBlank;

  const bySentence = scriptText
    .replace(/\s+/g, ' ')
    .trim()
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (bySentence.length <= 4) {
    return bySentence.length > 0 ? bySentence : ['Selamat datang di Intisari Remotion Studio.'];
  }

  const chunked: string[] = [];
  const step = Math.ceil(bySentence.length / 4);
  for (let i = 0; i < bySentence.length; i += step) {
    chunked.push(bySentence.slice(i, i + step).join(' '));
  }
  return chunked;
};

const synthesizeWhisperWords = (
  paragraphs: string[],
  wordsPerMinute: number
): { perParagraphWords: RawWhisperWord[][]; allWords: RawWhisperWord[]; totalDuration: number } => {
  const secPerWord = 60 / Math.max(90, Math.min(200, wordsPerMinute));
  const perParagraphWords: RawWhisperWord[][] = [];
  const allWords: RawWhisperWord[] = [];
  let cursor = 0.15;

  for (const para of paragraphs) {
    const tokens = para.split(/\s+/).filter(Boolean);
    const pWords: RawWhisperWord[] = [];
    for (const tok of tokens) {
      const lenBoost = Math.min(0.18, Math.max(0, (tok.length - 6) * 0.015));
      const dur = Number((secPerWord + lenBoost).toFixed(3));
      const start = Number(cursor.toFixed(3));
      const end = Number((cursor + Math.max(0.18, dur - 0.04)).toFixed(3));
      const item: RawWhisperWord = { word: tok, start, end };
      pWords.push(item);
      allWords.push(item);
      cursor += dur;
    }
    cursor += 0.35; // jeda nafas antar babak
    perParagraphWords.push(pWords);
  }

  const totalDuration = Number(Math.max(4.0, cursor + 0.25).toFixed(3));
  return { perParagraphWords, allWords, totalDuration };
};

const choosePresetForAct = (
  actIndex: number,
  text: string,
  sceneId: string,
  words: RawWhisperWord[],
  prevPresetId: string | null,
  accentColor: string
): ScenePresetConfig => {
  const lower = text.toLowerCase();
  const [kw1, kw2] = extractTwoKeywords(words);
  const numMatch = text.match(/\b(\d+(?:[.,]\d+)?)\b/);

  const candidates: Array<{ id: string; match: boolean; build: () => ScenePresetConfig }> = [
    {
      id: 'split-comparison',
      match: /(banding|lawan|versus|vs\b|lama.*baru|sebelum.*sesudah)/i.test(lower),
      build: () => ({
        sceneId,
        presetId: 'split-comparison',
        props: {
          title: 'PERBANDINGAN ALUR',
          leftLabel: 'CARA LAMA',
          rightLabel: 'SISTEM BARU',
          accentColor,
          rows: [
            { left: 'Manual & lambat', right: 'Deterministik & cepat', triggerKeyword: kw1 },
            { left: 'Sulit diulang', right: 'Siap render ulang', triggerKeyword: kw2 },
          ],
        },
      }),
    },
    {
      id: 'split-metric-bars',
      match: Boolean(numMatch) && /(jam|menit|detik|preset|persen|%|ribu|juta|kali)/i.test(lower),
      build: () => ({
        sceneId,
        presetId: 'split-metric-bars',
        props: {
          eyebrow: `DATA BABAK 0${actIndex + 1}`,
          title: 'SKALA & EFISIENSI',
          accentColor,
          bars: [
            { label: kw1.toUpperCase(), value: Number(numMatch?.[1].replace(',', '.')) || 85, unit: '', triggerKeyword: kw1 },
            { label: kw2.toUpperCase(), value: 100, unit: '%', triggerKeyword: kw2 },
          ],
        },
      }),
    },
    {
      id: 'corner-glass-checklist',
      match: true,
      build: () => ({
        sceneId,
        presetId: 'corner-glass-checklist',
        props: {
          title: `POIN KUNCI 0${actIndex + 1}`,
          accentColor,
          corner: actIndex % 2 === 0 ? 'top-left' : 'top-right',
          items: [
            { icon: 'check', text: text.slice(0, 46).trim(), triggerKeyword: kw1 },
            { icon: 'check', text: `Fokus utama: ${kw2}`, triggerKeyword: kw2 },
          ],
        },
      }),
    },
    {
      id: 'chapter-corner-stamp',
      match: true,
      build: () => ({
        sceneId,
        presetId: 'chapter-corner-stamp',
        props: {
          eyebrow: `BABAK 0${actIndex + 1}`,
          title: pickKeywordFromWords(words, 1).toUpperCase(),
          subtitle: text.slice(0, 58).trim(),
          accentColor,
        },
      }),
    },
  ];

  // Pilih kandidat paling cocok yang tidak mengulang presetId sebelumnya
  const matched = candidates.find((c) => c.match && c.id !== prevPresetId);
  if (matched) return matched.build();

  const fallback = candidates.find((c) => c.id !== prevPresetId) ?? candidates[2];
  return fallback.build();
};

export const buildZeroAssetEpisodePlan = (
  input: ZeroAssetEpisodeInput
): ZeroAssetEpisodePlan => {
  const aspectRatio = input.aspectRatio ?? '9:16';
  const coverDurationSec = input.coverDurationSec ?? 3.0;
  const audioFileName = input.audioFileName ?? 'voiceover.wav';
  const paragraphs = splitParagraphs(input.scriptText);

  const synth = synthesizeWhisperWords(paragraphs, input.wordsPerMinute ?? 140);
  const allWords = input.customWords && input.customWords.length > 0 ? input.customWords : synth.allWords;
  const totalAudioDur =
    input.customWords && input.customWords.length > 0
      ? Number(Math.max(4.0, (input.customWords[input.customWords.length - 1]?.end ?? 4.0) + 0.4).toFixed(3))
      : synth.totalDuration;

  const scenes: RawStoryboardScene[] = [
    {
      id: 'COVER',
      is_cover: true,
      narrative: input.title,
      start: 0,
      end: coverDurationSec,
      duration: coverDurationSec,
      image: 'COVER.png',
      image_prompt: `Abstract dark editorial studio backdrop for ${input.title}`,
    },
  ];

  const scenePresets: ScenePresetConfig[] = [];
  const hudMilestones: Array<{ fromSceneId: string; label: string; rightLabel: string; progress: number }> = [];
  let prevPresetId: string | null = null;

  paragraphs.forEach((para, idx) => {
    const pWords = synth.perParagraphWords[idx] ?? [];
    const rawStart = pWords[0]?.start ?? idx * 3.5;
    const rawEnd =
      idx === paragraphs.length - 1
        ? totalAudioDur
        : (synth.perParagraphWords[idx + 1]?.[0]?.start ?? rawStart + 3.5);
    const startSec = Number((coverDurationSec + rawStart).toFixed(3));
    const endSec = Number((coverDurationSec + Math.max(rawStart + 1.5, rawEnd)).toFixed(3));
    const sceneId = `ADEGAN_${String(idx + 1).padStart(2, '0')}`;
    const accent = ACCENT_CYCLE[idx % ACCENT_CYCLE.length];

    scenes.push({
      id: sceneId,
      narrative: para,
      start: startSec,
      end: endSec,
      duration: Number((endSec - startSec).toFixed(3)),
      image: `${sceneId}.png`,
      image_prompt: `Minimal geometric studio stage in dark slate with ${accent} accent`,
    });

    hudMilestones.push({
      fromSceneId: sceneId,
      label: `BABAK 0${idx + 1}`,
      rightLabel: `${idx + 1}/${paragraphs.length}`,
      progress: Number(((idx + 1) / paragraphs.length).toFixed(2)),
    });

    // Pasang preset pada babak 1..N-1 (sisakan babak terakhir bernafas dengan Lower-Left Pill)
    if (idx < paragraphs.length - 1 || paragraphs.length <= 2) {
      const presetCfg = choosePresetForAct(idx, para, sceneId, pWords, prevPresetId, accent);
      scenePresets.push(presetCfg);
      prevPresetId = presetCfg.presetId;
    }
  });

  const lastSceneId = scenes[scenes.length - 1]?.id ?? 'ADEGAN_01';
  const lastText = paragraphs[paragraphs.length - 1] ?? input.title;
  const titleWords = input.title.trim().split(/\s+/);
  const highlightWord = titleWords.length > 2 ? titleWords.slice(-2).join(' ') : input.title;
  const headlineMain =
    titleWords.length > 2 ? titleWords.slice(0, -2).join(' ').toUpperCase() : input.title.toUpperCase();

  const effectsConfig: StoryboardEffectsConfig = {
    styleProfile: {
      visualSignature: 'editorial-clean',
      pacingProfile: aspectRatio === '9:16' ? 'high-retention-pulse' : 'balanced-explainer',
    },
    audioDesign: {
      presetAutoSfx: true,
      sfxGain: 1.0,
    },
    heroHook: {
      style: 'cinematic-3tier',
      eyebrow: aspectRatio === '9:16' ? 'SHORT EXPLAINER' : 'DOKUMENTER STUDIO',
      headline: headlineMain,
      subPrefix: '',
      subHighlight: highlightWord.toUpperCase(),
      subSuffix: '',
      accentColor: '#38bdf8',
      durationInFrames: Math.round(coverDurationSec * 30) - 6,
    },
    cornerHud: {
      enabled: true,
      style: 'day-progress',
      accentColor: '#38bdf8',
      hideOnCover: true,
      milestones: hudMilestones,
    },
    subtitlePolicy: {
      mode: 'emphasis-only',
      layout: 'lower-left-pill',
      accentColor: '#22c55e',
      emphasisCallouts: [
        {
          sceneId: lastSceneId,
          text: lastText.slice(0, 62).trim(),
          icon: 'sparkles',
        },
      ],
    },
    scenePresets,
  };

  return {
    rawStoryboard: {
      title: input.title,
      aspect_ratio: aspectRatio,
      scenes,
    },
    whisperTranscript: {
      duration: totalAudioDur,
      words: allWords,
    },
    effectsConfig,
  };
};
