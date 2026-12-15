import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildStoryboardManifest } from '../src/utils/storyboardResolver.ts';
import { shouldHideCornerHud } from '../src/utils/emphasisSubtitleFilter.ts';

describe('Cinematic Center Overlay Variants & Anti-Duplication Suite (TDD)', () => {
  it('Rotasi otomatis anti-monoton: overlay berturut-turut tidak memakai varian sama dan default mengutamakan gaya center sinematik', () => {
    const manifest = buildStoryboardManifest({
      rawStoryboard: {
        title: 'Tes Anti Monoton',
        aspect_ratio: '16:9',
        scenes: [
          { id: 'ADEGAN_01', image: 'ADEGAN_01.jpg', start: 0, end: 4, text_overlay: 'OVERLAY: HARI GAJIAN #1 (tengah-atas, 00:00-00:03)' },
          { id: 'ADEGAN_02', image: 'ADEGAN_02.jpg', start: 4, end: 8, text_overlay: 'OVERLAY: BULAN KE-3 (tengah-atas, 00:04-00:07)' },
          { id: 'ADEGAN_03', image: 'ADEGAN_03.jpg', start: 8, end: 12, text_overlay: 'OVERLAY: BULAN KE-8 | BAYAR NANTI (tengah-atas, 00:08-00:11)' },
        ],
      },
      rawWords: [],
      availableFiles: new Set(['ADEGAN_01.jpg', 'ADEGAN_02.jpg', 'ADEGAN_03.jpg']),
      videoDurationsSec: new Map(),
      audioFileName: 'voice.wav',
      audioDurationSec: 12,
      fps: 30,
    });

    const v1 = manifest.scenes[0].overlay?.variant;
    const v2 = manifest.scenes[1].overlay?.variant;
    const v3 = manifest.scenes[2].overlay?.variant;

    assert.ok(v1 && v1 !== 'top-pill', `Expected cinematic variant, got ${v1}`);
    assert.ok(v2 && v2 !== v1, `Expected different variant from ${v1}, got ${v2}`);
    assert.ok(v3 && v3 !== v2, `Expected different variant from ${v2}, got ${v3}`);
    assert.equal(v3, 'center-kinetic-split');
  });

  it('overlayStyleOverrides[] menerapkan varian, eyebrow, subtitle, dan accentColor dari storyboard_effects.json', () => {
    const manifest = buildStoryboardManifest({
      rawStoryboard: {
        title: 'Tes Overrides',
        aspect_ratio: '16:9',
        scenes: [
          { id: 'ADEGAN_06', image: 'ADEGAN_06.jpg', start: 0, end: 5, text_overlay: 'OVERLAY: HARI GAJIAN #1 (tengah-atas, 00:00-00:03)' },
        ],
      },
      rawWords: [],
      availableFiles: new Set(['ADEGAN_06.jpg']),
      videoDurationsSec: new Map(),
      audioFileName: 'voice.wav',
      audioDurationSec: 5,
      fps: 30,
      effectsConfig: {
        overlayStyleOverrides: [
          {
            sceneId: 'ADEGAN_06',
            variant: 'center-editorial-title',
            eyebrow: 'BABAK I · AWAL SIMULASI',
            subtitle: 'PENGHASILAN NAIK +RP 1.000.000 / BULAN',
            accentColor: '#f59e0b',
          },
        ],
      },
    });

    const ov = manifest.scenes[0].overlay;
    assert.equal(ov?.variant, 'center-editorial-title');
    assert.equal(ov?.position, 'center');
    assert.equal(ov?.eyebrow, 'BABAK I · AWAL SIMULASI');
    assert.equal(ov?.subtitle, 'PENGHASILAN NAIK +RP 1.000.000 / BULAN');
    assert.equal(ov?.accentColor, '#f59e0b');
  });

  it('shouldHideCornerHud otomatis menyembunyikan CornerHUD saat overlay center-* aktif agar 0 duplikasi', () => {
    const cornerHud = {
      enabled: true,
      style: 'day-progress',
      accentColor: '#f59e0b',
      hideOnCover: true,
      hideOnSceneIds: [],
      milestones: [
        { fromSceneId: 'ADEGAN_06', label: 'HARI GAJIAN #1', startFrame: 0 },
      ],
    };

    const sceneWithCenter = {
      id: 'ADEGAN_06',
      index: 1,
      isCover: false,
      mediaType: 'image',
      assetPath: 'storyboard/ADEGAN_06.jpg',
      start: 0,
      end: 5,
      duration: 5,
      startFrame: 0,
      endFrame: 150,
      durationInFrames: 150,
      playbackRate: 1,
      actualVideoDurationSec: null,
      kenBurnsMode: 'zoom-in',
      cameraPreset: 'dramatic-zoom-in',
      overlay: {
        text: 'HARI GAJIAN #1',
        position: 'center',
        durationSec: 3,
        variant: 'center-editorial-title',
      },
      narrative: 'Hari gajian pertama.',
    };

    assert.equal(shouldHideCornerHud(sceneWithCenter, cornerHud), true);
  });

  it('overlayStyleOverrides[] dapat menyuntikkan overlay penekanan baru saat text_overlay JSON kosong', () => {
    const manifest = buildStoryboardManifest({
      rawStoryboard: {
        title: 'Tes Injeksi Overlay Mandiri',
        aspect_ratio: '16:9',
        scenes: [
          { id: 'ADEGAN_011', image: 'ADEGAN_11.jpg', start: 0, end: 4, text_overlay: null },
          { id: 'ADEGAN_088', image: 'ADEGAN_88.jpg', start: 4, end: 8, text_overlay: 'OVERLAY: HARI KE-6-9 (tengah-atas, 2s)' },
        ],
      },
      rawWords: [],
      availableFiles: new Set(['ADEGAN_11.jpg', 'ADEGAN_88.jpg']),
      videoDurationsSec: new Map(),
      audioFileName: 'voice.wav',
      audioDurationSec: 8,
      fps: 30,
      effectsConfig: {
        overlayStyleOverrides: [
          {
            sceneId: 'ADEGAN_011',
            variant: 'center-alert-impact',
            text: 'SENSOR RUSAK?',
            eyebrow: 'DUGAAN AWAL',
            subtitle: 'Atau anomali sebenarnya?',
            accentColor: '#f59e0b',
            durationSec: 2.4,
          },
          {
            sceneId: 'ADEGAN_088',
            variant: 'center-time-stamp',
            text: 'HARI KE-8',
          },
        ],
      },
    });

    const injected = manifest.scenes[0].overlay;
    assert.equal(injected?.text, 'SENSOR RUSAK?');
    assert.equal(injected?.variant, 'center-alert-impact');
    assert.equal(injected?.position, 'center');
    assert.equal(injected?.eyebrow, 'DUGAAN AWAL');
    assert.equal(injected?.subtitle, 'Atau anomali sebenarnya?');
    assert.equal(injected?.durationSec, 2.4);

    // Override text pada rawOverlay yang sudah ada tetap merapikan teks tampilan
    assert.equal(manifest.scenes[1].overlay?.text, 'HARI KE-8');
    assert.equal(manifest.stats.overlayCount, 2);
  });

  it('Guard anti-tabrakan: injeksi overlay otomatis ditahan jika adegan memakai scenePreset atau emphasisCallout', () => {
    const manifest = buildStoryboardManifest({
      rawStoryboard: {
        title: 'Tes Guard Anti Tabrakan Overlay',
        aspect_ratio: '16:9',
        scenes: [
          { id: 'ADEGAN_017', image: 'ADEGAN_17.jpg', start: 0, end: 5, text_overlay: null },
          { id: 'ADEGAN_048', image: 'ADEGAN_48.jpg', start: 5, end: 10, text_overlay: null },
          { id: 'ADEGAN_050', image: 'ADEGAN_50.jpg', start: 10, end: 15, text_overlay: null },
        ],
      },
      rawWords: [],
      availableFiles: new Set(['ADEGAN_17.jpg', 'ADEGAN_48.jpg', 'ADEGAN_50.jpg']),
      videoDurationsSec: new Map(),
      audioFileName: 'voice.wav',
      audioDurationSec: 15,
      fps: 30,
      effectsConfig: {
        scenePresets: [
          { sceneId: 'ADEGAN_017', presetId: 'map-pin-flyover', props: { title: 'PETA' } },
        ],
        subtitlePolicy: {
          mode: 'emphasis-only',
          layout: 'lower-left-pill',
          emphasisCallouts: [{ sceneId: 'ADEGAN_048', text: 'Callout penting' }],
        },
        overlayStyleOverrides: [
          { sceneId: 'ADEGAN_017', variant: 'center-editorial-title', text: 'SEHARUSNYA TERTAHAN PRESET' },
          { sceneId: 'ADEGAN_048', variant: 'center-editorial-title', text: 'SEHARUSNYA TERTAHAN CALLOUT' },
          { sceneId: 'ADEGAN_050', variant: 'center-editorial-title' }, // tanpa text pada rawOverlay null -> tetap null
        ],
      },
    });

    assert.equal(manifest.scenes[0].overlay, null);
    assert.equal(manifest.scenes[1].overlay, null);
    assert.equal(manifest.scenes[2].overlay, null);
    assert.equal(manifest.stats.overlayCount, 0);
  });
});
