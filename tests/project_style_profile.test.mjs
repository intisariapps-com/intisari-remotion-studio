import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeProjectStyleProfile,
  resolvePresetVisualSignature,
} from '../src/utils/projectStyleProfile.ts';
import { computeSplitTiltedGeometry } from '../src/utils/sdkBackdropStyle.ts';
import { buildStoryboardManifest } from '../src/utils/storyboardResolver.ts';

describe('Project StyleProfile & 3-Signature Split Stage Suite (TDD Isolation)', () => {
  it('normalizeProjectStyleProfile mengembalikan default aman untuk input kosong/invalid dan menerima nilai valid', () => {
    const def = normalizeProjectStyleProfile(undefined);
    assert.equal(def.visualSignature, 'editorial-clean');
    assert.equal(def.pacingProfile, 'balanced-explainer');
    assert.equal(def.defaultMediaSide, 'right');

    const bad = normalizeProjectStyleProfile({ visualSignature: 'invalid', pacingProfile: 'invalid' });
    assert.equal(bad.visualSignature, 'editorial-clean');
    assert.equal(bad.pacingProfile, 'balanced-explainer');

    const custom = normalizeProjectStyleProfile({
      visualSignature: 'fullbleed-scrim',
      pacingProfile: 'high-retention-pulse',
      defaultMediaSide: 'left',
      defaultParticles: 'embers',
    });
    assert.equal(custom.visualSignature, 'fullbleed-scrim');
    assert.equal(custom.pacingProfile, 'high-retention-pulse');
    assert.equal(custom.defaultMediaSide, 'left');
    assert.equal(custom.defaultParticles, 'embers');
  });

  it('resolvePresetVisualSignature memprioritaskan override preset, lalu styleProfile proyek, lalu fallback', () => {
    const profile = normalizeProjectStyleProfile({ visualSignature: 'editorial-clean' });
    assert.equal(resolvePresetVisualSignature('tilted-storycard', profile), 'tilted-storycard');
    assert.equal(resolvePresetVisualSignature(undefined, profile), 'editorial-clean');
    assert.equal(resolvePresetVisualSignature(undefined, null, 'tilted-storycard'), 'tilted-storycard');
  });

  it('computeSplitTiltedGeometry menyesuaikan geometri untuk editorial-clean (0deg), fullbleed-scrim (100% media), dan tilted-storycard (±1.2deg)', () => {
    const ed = computeSplitTiltedGeometry('right', 1920, 1080, 'editorial-clean');
    assert.equal(ed.tiltDeg, 0);
    assert.equal(ed.visualSignature, 'editorial-clean');
    assert.ok(ed.mediaBox.x > ed.textBox.x + ed.textBox.width);

    const fb = computeSplitTiltedGeometry('right', 1920, 1080, 'fullbleed-scrim');
    assert.equal(fb.tiltDeg, 0);
    assert.equal(fb.visualSignature, 'fullbleed-scrim');
    assert.equal(fb.mediaBox.x, 0);
    assert.equal(fb.mediaBox.y, 0);
    assert.equal(fb.mediaBox.width, 1920);
    assert.equal(fb.mediaBox.height, 1080);

    const tilted = computeSplitTiltedGeometry('left', 1920, 1080, 'tilted-storycard');
    assert.equal(tilted.tiltDeg, -1.2);
    assert.equal(tilted.visualSignature, 'tilted-storycard');
  });

  it('buildStoryboardManifest menyimpan styleProfile dan menyinkronkan Cue Sync untuk corner-glass-checklist & split-metric-bars', () => {
    const manifest = buildStoryboardManifest({
      rawStoryboard: {
        title: 'Tes StyleProfile & Preset Baru',
        aspect_ratio: '16:9',
        scenes: [
          { id: 'ADEGAN_01', image: 'ADEGAN_01.jpg', start: 0, end: 6, narrative: 'Beli beras dua puluh kilo dan kacang hijau.' },
          { id: 'ADEGAN_02', image: 'ADEGAN_02.jpg', start: 6, end: 12, narrative: 'Bubur jauh lebih hemat daripada nasi.' },
        ],
      },
      rawWords: [
        { word: 'beras', start: 0.8, end: 1.2 },
        { word: 'kacang', start: 3.5, end: 4.0 },
        { word: 'bubur', start: 6.5, end: 7.0 },
        { word: 'nasi', start: 9.2, end: 9.6 },
      ],
      availableFiles: new Set(['ADEGAN_01.jpg', 'ADEGAN_02.jpg']),
      videoDurationsSec: new Map(),
      audioFileName: 'voice.wav',
      audioDurationSec: 12,
      fps: 30,
      effectsConfig: {
        styleProfile: {
          visualSignature: 'editorial-clean',
          pacingProfile: 'high-retention-pulse',
        },
        scenePresets: [
          {
            sceneId: 'ADEGAN_01',
            presetId: 'corner-glass-checklist',
            props: {
              title: 'BELANJA',
              items: [
                { text: 'Beras 20 kg', style: 'check', triggerKeyword: 'beras' },
                { text: 'Kacang hijau', style: 'check', triggerKeyword: 'kacang' },
              ],
            },
          },
          {
            sceneId: 'ADEGAN_02',
            presetId: 'split-metric-bars',
            props: {
              eyebrow: 'EFISIENSI',
              title: 'BUBUR VS NASI',
              bars: [
                { label: 'Bubur', valueLabel: '3x', percent: 90, triggerKeyword: 'bubur' },
                { label: 'Nasi', valueLabel: '1x', percent: 35, triggerKeyword: 'nasi' },
              ],
            },
          },
        ],
      },
    });

    assert.equal(manifest.styleProfile?.visualSignature, 'editorial-clean');
    assert.equal(manifest.styleProfile?.pacingProfile, 'high-retention-pulse');
    const items = manifest.scenes[0].scenePreset?.props?.items;
    const bars = manifest.scenes[1].scenePreset?.props?.bars;
    assert.ok(Array.isArray(items) && typeof items[0].revealFrame === 'number' && items[1].revealFrame > items[0].revealFrame);
    assert.ok(Array.isArray(bars) && typeof bars[0].revealFrame === 'number' && bars[1].revealFrame > bars[0].revealFrame);
  });
});
