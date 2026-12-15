import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildStoryboardManifest } from '../src/utils/storyboardResolver.ts';
import { buildCueSyncReport } from '../src/utils/multiSceneSpanResolver.ts';
import { selectAnimatedClips } from '../src/utils/animatedClipsSelector.ts';
import {
  selectActiveSubtitleChunk,
  shouldHideCornerHud,
} from '../src/utils/emphasisSubtitleFilter.ts';

describe('Generic Scene Presets Dispatcher & Anti-Collision Suite (TDD Isolation)', () => {
  it('Memetakan scenePresets[] ke adegan image saja (tidak menimpa video), mematikan overlay lama, dan auto-suppress HUD/Subtitle', () => {
    const mockRaw = {
      title: 'Test Alternating Presets',
      aspect_ratio: '16:9',
      scenes: [
        {
          id: 'ADEGAN_001',
          is_cover: false,
          image: 'ADEGAN_01.jpg',
          video_file: 'ADEGAN_001.mp4',
          start: 0,
          end: 5,
          text_overlay: "OVERLAY | 'VIDEO' (tengah-atas)",
          narrative: 'Adegan video pembuka.',
        },
        {
          id: 'ADEGAN_002',
          is_cover: false,
          image: 'ADEGAN_02.jpg',
          start: 5,
          end: 12,
          text_overlay: "OVERLAY | 'HARGA NAIK' (tengah-atas)",
          narrative: 'Harga air galon melonjak dari Rp6.000 menjadi Rp25.000.',
        },
      ],
    };

    const manifest = buildStoryboardManifest({
      rawStoryboard: mockRaw,
      rawWords: [
        { word: 'Rp25.000', start: 6.0, end: 7.0 },
      ],
      availableFiles: new Set(['ADEGAN_01.jpg', 'ADEGAN_001.mp4', 'ADEGAN_02.jpg']),
      videoDurationsSec: new Map([['ADEGAN_001.mp4', 10.0]]),
      audioFileName: 'vo.wav',
      audioDurationSec: 12,
      fps: 30,
      effectsConfig: {
        scenePresets: [
          {
            sceneId: 'ADEGAN_001',
            presetId: 'price-surge-card',
            props: { itemLabel: 'HARUS DIABAIKAN KARENA VIDEO' },
          },
          {
            sceneId: 'ADEGAN_002',
            presetId: 'price-surge-card',
            props: {
              eyebrow: '6 JAM BLACKOUT',
              itemLabel: 'HARGA AIR GALON',
              beforeValue: 6000,
              afterValue: 25000,
              surgeBadge: '+316%',
              caption: 'Habis dalam 2 jam',
            },
          },
        ],
        cornerHud: {
          enabled: true,
          style: 'day-progress',
          milestones: [{ fromSceneId: 'ADEGAN_001', label: 'HARI 1', progress: 0.1 }],
        },
        subtitlePolicy: {
          mode: 'emphasis-only',
          autoDetect: true,
        },
      },
    });

    // ADEGAN_001 bertipe video -> scenePreset wajib null (prioritas Video-over-Image)
    assert.equal(manifest.scenes[0].mediaType, 'video');
    assert.equal(manifest.scenes[0].scenePreset, null);

    // ADEGAN_002 bertipe image -> scenePreset aktif & overlay lama otomatis mati
    assert.equal(manifest.scenes[1].mediaType, 'image');
    assert.equal(manifest.scenes[1].scenePreset?.presetId, 'price-surge-card');
    assert.equal(manifest.scenes[1].overlay, null);
    assert.equal(manifest.stats.scenePresetCount, 1);

    // Auto-suppress Corner HUD & Subtitle saat scenePreset layar penuh aktif
    assert.equal(shouldHideCornerHud(manifest.scenes[1], manifest.cornerHud), true);
    const sub = selectActiveSubtitleChunk({
      words: manifest.words,
      scenes: manifest.scenes,
      frame: 195,
      policy: manifest.subtitlePolicy,
    });
    assert.equal(sub, null);

    // animatedClipsSelector otomatis menangkap ADEGAN_002 di mode 'presets'
    const presetClips = selectAnimatedClips(manifest, { only: 'presets' });
    assert.equal(presetClips.length, 1);
    assert.equal(presetClips[0].sceneId, 'ADEGAN_002');
    assert.equal(presetClips[0].fileName, '01_ADEGAN_002_price-surge-card.mp4');
  });

  it('Unified Chronological scenePresets[]: mendukung split-dossier & split-quote dengan Cue Sync bullets[] + bottomPill', () => {
    const manifest = buildStoryboardManifest({
      rawStoryboard: {
        title: 'Test Unified Chronological',
        aspect_ratio: '16:9',
        scenes: [
          { id: 'ADEGAN_01', image: 'ADEGAN_01.jpg', start: 0, end: 6, narrative: 'Kepala gudang memeriksa beras.' },
          { id: 'ADEGAN_02', image: 'ADEGAN_02.jpg', start: 6, end: 11, narrative: 'Kutipan refleksi hari ketiga.' },
        ],
      },
      rawWords: [
        { word: 'gudang', start: 1.5, end: 1.9 },
        { word: 'beras', start: 4.0, end: 4.4 },
      ],
      availableFiles: new Set(['ADEGAN_01.jpg', 'ADEGAN_02.jpg']),
      videoDurationsSec: new Map(),
      audioFileName: 'vo.wav',
      audioDurationSec: 11,
      fps: 30,
      effectsConfig: {
        scenePresets: [
          {
            sceneId: 'ADEGAN_01',
            presetId: 'split-dossier',
            props: {
              topBadge: 'HARI 1',
              title: 'BAGAS',
              bullets: [{ icon: 'factory', text: 'Kepala gudang', triggerKeyword: 'gudang' }],
              bottomPill: 'STOK BERAS',
              bottomPillTriggerKeyword: 'beras',
            },
          },
          {
            sceneId: 'ADEGAN_02',
            presetId: 'split-quote',
            props: {
              topBadge: 'HARI 3',
              quoteText: 'Stok sebulan habis dalam seminggu.',
            },
          },
        ],
      },
    });

    assert.equal(manifest.scenes[0].scenePreset?.presetId, 'split-dossier');
    assert.equal(manifest.scenes[1].scenePreset?.presetId, 'split-quote');
    const cue = buildCueSyncReport(manifest.scenes, manifest.words);
    assert.equal(cue.total, 2);
    assert.equal(cue.matched, 2);
    assert.equal(cue.fallbacks.length, 0);
    assert.ok(typeof manifest.scenes[0].scenePreset?.props?.bottomPillRevealFrame === 'number');
  });
});
