import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ICON_SVG_DEFINITIONS,
  resolveSceneIconKind,
} from '../src/utils/iconTokens.ts';
import {
  normalizeSurvivalHudItems,
  normalizeTimelineNodes,
  parseHoursElapsed,
} from '../src/utils/presetPropSanitizer.ts';
import { shouldHideCornerHud } from '../src/utils/emphasisSubtitleFilter.ts';

describe('SceneIcon Resolver, Prop Sanitizer & Dossier HUD Guard Suite (TDD)', () => {
  it('resolveSceneIconKind mengenali emoji Unicode dan seluruh 24 token Lucide episode Mencari Kerja sebagai SVG', () => {
    assert.equal(resolveSceneIconKind('⚡').kind, 'emoji');
    assert.equal(resolveSceneIconKind('📄').kind, 'emoji');

    const realEpisodeTokens = [
      'file-text',
      'image',
      'shield-check',
      'badge-check',
      'calendar',
      'ruler',
      'eye-off',
      'briefcase',
      'shield',
      'search-check',
      'piggy-bank',
      'message-square',
      'backpack',
      'compass',
      'wrench',
      'graduation-cap',
      'clock',
      'factory',
      'coffee',
      'wallet',
      'coins',
      'alert-triangle',
    ];

    for (const token of realEpisodeTokens) {
      const resolved = resolveSceneIconKind(token);
      assert.equal(resolved.kind, 'svg', `Token "${token}" wajib terpetakan ke SVG`);
      assert.ok(
        ICON_SVG_DEFINITIONS[resolved.token],
        `SVG definition untuk "${resolved.token}" wajib tersedia`
      );
    }

    // Token ASCII tak dikenal fallback ke SVG generik (tidak pernah dicetak sebagai raw text)
    const unknown = resolveSceneIconKind('some-future-lucide-icon');
    assert.equal(unknown.kind, 'svg');
  });

  it('parseHoursElapsed menormalisasi string ("3 JAM", "05:45") dan angka tanpa pernah menghasilkan NaN', () => {
    assert.equal(parseHoursElapsed(6), 6);
    assert.equal(parseHoursElapsed('3 JAM'), 3);
    assert.equal(parseHoursElapsed('05:45'), 5.75);
    assert.equal(parseHoursElapsed('1.5'), 1.5);
    assert.equal(parseHoursElapsed('tidak-valid'), 6);
    assert.equal(parseHoursElapsed(undefined), 6);
  });

  it('normalizeSurvivalHudItems & normalizeTimelineNodes memetakan alias bars[] dan milestones[] dengan aman', () => {
    const hud = normalizeSurvivalHudItems({
      bars: [
        { label: 'Cadangan Energi', percent: 42, color: '#f59e0b' },
        { label: 'Sumber Daya', percent: 20, color: '#ef4444' },
      ],
    });
    assert.equal(hud.length, 2);
    assert.equal(hud[0].fromPercent, 100);
    assert.equal(hud[0].toPercent, 42);
    assert.equal(hud[0].valueText, '42%');
    assert.equal(hud[0].statusTag, 'WASPADA');
    assert.equal(hud[1].statusTag, 'KRITIS');

    const nodes = normalizeTimelineNodes({
      milestones: [
        { label: 'HARI 27', title: 'Data Lengkap', detail: 'Kirim ke tim internasional', revealFrame: 45 },
      ],
    });
    assert.equal(nodes.length, 1);
    assert.equal(nodes[0].label, 'HARI 27');
    assert.equal(nodes[0].status, 'Data Lengkap');
    assert.equal(nodes[0].detail, 'Kirim ke tim internasional');
    assert.equal(nodes[0].revealFrame, 45);
  });

  it('shouldHideCornerHud menyembunyikan CornerHUD saat dossierCard atau quoteCard aktif', () => {
    const cornerHud = {
      enabled: true,
      style: 'day-progress',
      accentColor: '#f59e0b',
      hideOnCover: true,
      hideOnSceneIds: [],
      milestones: [{ fromSceneId: 'ADEGAN_50', label: 'BABAK 2', startFrame: 0 }],
    };

    const baseScene = {
      id: 'ADEGAN_58',
      index: 58,
      isCover: false,
      mediaType: 'image',
      assetPath: 'storyboard/ADEGAN_58.jpg',
      start: 200,
      end: 220,
      duration: 20,
      startFrame: 6000,
      endFrame: 6600,
      durationInFrames: 600,
      playbackRate: 1,
      actualVideoDurationSec: null,
      kenBurnsMode: 'zoom-in',
      cameraPreset: 'dramatic-zoom-in',
      overlay: null,
      narrative: 'Syarat wajib map coklat.',
    };

    assert.equal(
      shouldHideCornerHud(
        {
          ...baseScene,
          dossierCard: {
            sceneId: 'ADEGAN_58',
            topBadge: 'ATURAN #1',
            title: 'SYARAT',
            bullets: [{ icon: 'file-text', text: 'KK' }],
            bottomPill: 'OK',
          },
        },
        cornerHud
      ),
      true
    );

    assert.equal(
      shouldHideCornerHud(
        {
          ...baseScene,
          quoteCard: {
            sceneId: 'ADEGAN_08',
            quoteText: 'Pesan ayah',
          },
        },
        cornerHud
      ),
      true
    );
  });
});
