import type {
  CornerHudMilestone,
  EmphasisCalloutItem,
  HeroHookConfig,
  RawStoryboardJson,
  RawStoryboardScene,
  ScenePresetConfig,
  StoryboardEffectsConfig,
} from '../types/storyboard';
import { parseOverlayText } from './storyboardResolver.ts';
import { detectTeksGambarPromptGaps } from './editorOverlayExporter.ts';

export interface ScaffoldEffectsOptions {
  rawStoryboard: RawStoryboardJson;
  videoSceneIds?: Set<string>;
  accentColor?: string;
}

const isVideoScene = (
  scene: RawStoryboardScene,
  videoSceneIds?: Set<string>
): boolean => {
  if (videoSceneIds && videoSceneIds.has(scene.id.toUpperCase())) {
    return true;
  }
  return Boolean(
    scene.media_mode?.toLowerCase() === 'video' ||
      (scene.video_file && scene.video_file.trim().length > 0)
  );
};

const shortenText = (text: string, maxLen: number): string => {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trim()}…`;
};

const pickMilestoneIcon = (label: string): string => {
  if (/GAJIAN|RP|UANG|SALDO/i.test(label)) return '💰';
  if (/KEMBALI|REFLEKSI/i.test(label)) return '🔄';
  if (/TAHUN/i.test(label)) return '⏳';
  return '📅';
};

const pickCalloutIcon = (text: string): string => {
  if (/RP|BIAYA|SALDO|GAJI|CICILAN/i.test(text)) return '💰';
  if (/JATUH TEMPO|HABIS|BUNGA/i.test(text)) return '⚠️';
  if (/KOPI/i.test(text)) return '☕';
  if (/KOMENTAR|IKUTI/i.test(text)) return '💬';
  return '📌';
};

const buildHeroHookFromCover = (
  rawStoryboard: RawStoryboardJson,
  coverScene: RawStoryboardScene | undefined,
  accentColor: string
): HeroHookConfig | undefined => {
  const coverOverlay = parseOverlayText(coverScene?.text_overlay);
  const titleUpper = (rawStoryboard.title || '').trim().toUpperCase();
  if (!coverOverlay && !titleUpper) return undefined;

  const words = titleUpper.split(/\s+/).filter(Boolean);
  const splitPoint = Math.max(1, Math.min(3, Math.floor(words.length / 3)));
  const eyebrow = words.length >= 4 ? words.slice(0, splitPoint).join(' ') : 'SIMULASI KISAH';
  const headline =
    words.length >= 4 ? words.slice(splitPoint).join(' ') : titleUpper || coverOverlay?.text || '';

  return {
    style: 'cinematic-3tier',
    eyebrow,
    headline,
    subPrefix: coverOverlay ? 'BERAWAL DARI: ' : '',
    subHighlight: coverOverlay ? coverOverlay.text : 'SIMULASI PENUH',
    subSuffix: '',
    accentColor,
    durationInFrames: 145,
  };
};

/**
 * Menghasilkan draf konfigurasi `storyboard_effects.json` secara deterministik dari
 * catatan `OVERLAY:`, `TEKS_GAMBAR:`, dan narasi JSON dengan mematuhi aturan
 * anti-video-override dan Semantic Fit Gate dasar.
 */
export const scaffoldEffectsFromStoryboard = ({
  rawStoryboard,
  videoSceneIds,
  accentColor = '#f59e0b',
}: ScaffoldEffectsOptions): StoryboardEffectsConfig => {
  const scenes = rawStoryboard.scenes ?? [];
  const coverScene = scenes.find(
    (s) => s.is_cover || s.id.toUpperCase() === 'COVER'
  );
  const heroHook = buildHeroHookFromCover(rawStoryboard, coverScene, accentColor);

  const milestones: CornerHudMilestone[] = [];
  const scenePresets: ScenePresetConfig[] = [];
  const emphasisCallouts: EmphasisCalloutItem[] = [];
  const presetAssignedIds = new Set<string>();

  const narrativeScenes = scenes.filter(
    (s) => !s.is_cover && s.id.toUpperCase() !== 'COVER'
  );

  // 1. Deteksi penanda waktu/fase untuk Corner HUD & preset jam/VS pada adegan image
  const milestoneCandidates: Array<{ scene: RawStoryboardScene; label: string; index: number }> = [];

  narrativeScenes.forEach((scene, index) => {
    const parsed = parseOverlayText(scene.text_overlay);
    if (!parsed) return;

    const text = parsed.text;
    const isVideo = isVideoScene(scene, videoSceneIds);

    // 1a. Penanda waktu/fase -> Corner HUD
    if (/\b(?:HARI|BULAN|TAHUN|MINGGU|KEMBALI\s+KE)\b/i.test(text)) {
      milestoneCandidates.push({ scene, label: text, index });
    }

    if (isVideo) {
      return;
    }

    // 1b. Pola perpindahan jam: "09:00 -> 10:00 HABIS" -> clock-flip-card
    const rangeClock = text.match(/(\d{1,2}:\d{2})\s*(?:->|→|-)\s*(\d{1,2}:\d{2})(?:\s+(.*))?/);
    if (rangeClock) {
      presetAssignedIds.add(scene.id.toUpperCase());
      scenePresets.push({
        sceneId: scene.id,
        presetId: 'clock-flip-card',
        props: {
          eyebrow: 'PERUBAHAN WAKTU',
          fromTime: rangeClock[1].padStart(5, '0'),
          toTime: rangeClock[2].padStart(5, '0'),
          caption: shortenText(rangeClock[3] || scene.narrative || text, 56).toUpperCase(),
          accentColor,
        },
      });
      return;
    }

    // 1c. Pola jam tunggal: "02:00 PAGI" -> clock-analog-sweep
    const singleClock = text.match(/^(\d{1,2}:\d{2})(?:\s+(PAGI|SIANG|SORE|MALAM|WIB))?$/i);
    if (singleClock) {
      presetAssignedIds.add(scene.id.toUpperCase());
      scenePresets.push({
        sceneId: scene.id,
        presetId: 'clock-analog-sweep',
        props: {
          label: text.toUpperCase(),
          subtitle: shortenText(scene.narrative || text, 58).toUpperCase(),
          hoursElapsed: 2,
          accentColor: '#f43f5e',
        },
      });
      return;
    }

    // 1d. Pola perbandingan: "KEBUTUHAN VS KEINGINAN" -> split-comparison
    const vsMatch = text.match(/^(.+?)\s+\bVS\b\s+(.+)$/i);
    if (vsMatch) {
      presetAssignedIds.add(scene.id.toUpperCase());
      scenePresets.push({
        sceneId: scene.id,
        presetId: 'split-comparison',
        props: {
          left: {
            tag: vsMatch[1].trim().toUpperCase(),
            metric: 'PILIHAN A',
            headline: shortenText(scene.narrative || vsMatch[1], 60),
            accentColor: '#38bdf8',
          },
          right: {
            tag: vsMatch[2].trim().toUpperCase(),
            metric: 'PILIHAN B',
            headline: shortenText(scene.narrative || vsMatch[2], 60),
            accentColor: '#f43f5e',
          },
          centerBadge: 'VS',
        },
      });
    }
  });

  // Susun milestones CornerHUD dengan progress terdistribusi
  const totalNarrative = Math.max(1, narrativeScenes.length - 1);
  for (const m of milestoneCandidates) {
    milestones.push({
      fromSceneId: m.scene.id,
      label: shortenText(m.label, 24).toUpperCase(),
      rightLabel: 'FASE',
      subLabel: shortenText(m.scene.narrative || m.label, 26).toUpperCase(),
      progress: Number(Math.max(0.05, Math.min(1, (m.index + 1) / totalNarrative)).toFixed(2)),
      icon: pickMilestoneIcon(m.label),
    });
  }

  // 2. Sisa OVERLAY non-milestone & non-preset + gap TEKS_GAMBAR -> emphasisCallouts (lower-left-pill)
  const milestoneSceneIds = new Set(milestoneCandidates.map((m) => m.scene.id.toUpperCase()));
  for (const scene of narrativeScenes) {
    const idUpper = scene.id.toUpperCase();
    if (presetAssignedIds.has(idUpper) || milestoneSceneIds.has(idUpper)) continue;
    const parsed = parseOverlayText(scene.text_overlay);
    if (!parsed) continue;

    emphasisCallouts.push({
      sceneId: scene.id,
      icon: pickCalloutIcon(parsed.text),
      text: `${parsed.text} — ${shortenText(scene.narrative || '', 54)}`.replace(/\s+—\s*$/, ''),
    });
  }

  const gaps = detectTeksGambarPromptGaps(narrativeScenes);
  for (const gap of gaps) {
    const idUpper = gap.sceneId.toUpperCase();
    if (presetAssignedIds.has(idUpper)) continue;
    if (emphasisCallouts.some((c) => c.sceneId.toUpperCase() === idUpper)) continue;
    emphasisCallouts.push({
      sceneId: gap.sceneId,
      icon: pickCalloutIcon(gap.expectedText),
      text: gap.expectedText,
    });
  }

  return {
    ...(heroHook ? { heroHook } : {}),
    ...(scenePresets.length > 0 ? { scenePresets } : {}),
    ...(milestones.length > 0
      ? {
          cornerHud: {
            enabled: true,
            style: 'day-progress',
            accentColor,
            hideOnCover: true,
            milestones,
          },
        }
      : {}),
    subtitlePolicy: {
      mode: 'emphasis-only',
      layout: 'lower-left-pill',
      autoDetect: true,
      accentColor,
      emphasisCallouts,
    },
  };
};
