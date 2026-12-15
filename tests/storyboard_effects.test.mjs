import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildStoryboardManifest } from '../src/utils/storyboardResolver.ts';

const createMockRaw = () => ({
  title: 'Test Episode',
  aspect_ratio: '16:9',
  scenes: [
    {
      id: 'COVER',
      is_cover: true,
      image: 'COVER.jpg',
      asset_file: 'COVER.jpg',
      start: 0.0,
      end: 1.0,
      text_overlay: 'OVERLAY: JUDUL LAMA (tengah atas)',
    },
    {
      id: 'ADEGAN_001',
      is_cover: false,
      image: 'ADEGAN_01.jpg',
      video_file: 'ADEGAN_001.mp4',
      start: 1.0,
      end: 5.0,
      narrative: 'Adegan video pembuka.',
    },
    {
      id: 'ADEGAN_057',
      is_cover: false,
      image: 'ADEGAN_57.jpg',
      start: 5.0,
      end: 10.0,
      narrative: 'Makanan tersisa dua belas bungkus biskuit.',
    },
  ],
});

describe('Storyboard Reusable Effects Preset Suite (TDD Isolation)', () => {
  it('Fallback aman jika effectsConfig tidak diberikan (tanpa error, heroHook=null, dossierCard=null)', () => {
    const manifest = buildStoryboardManifest({
      rawStoryboard: createMockRaw(),
      rawWords: [{ word: 'Tes', start: 0, end: 0.4 }],
      availableFiles: new Set(['COVER.jpg', 'ADEGAN_01.jpg', 'ADEGAN_001.mp4', 'ADEGAN_57.jpg']),
      videoDurationsSec: new Map([['ADEGAN_001.mp4', 10.0]]),
      audioFileName: 'voice.wav',
      audioDurationSec: 9.0,
      fps: 30,
    });

    assert.equal(manifest.heroHook, null);
    assert.equal(manifest.stats.dossierCardCount, 0);
    assert.equal(manifest.scenes[2].dossierCard, null);
    assert.notEqual(manifest.scenes[0].overlay, null);
  });

  it('Menggabungkan heroHook dan dossierCards ke manifest, serta menonaktifkan overlay COVER saat heroHook aktif', () => {
    const effectsConfig = {
      heroHook: {
        style: 'cinematic-3tier',
        eyebrow: 'BAGAIMANA JIKA KAMU',
        headline: 'TERJEBAK BANJIR DI STASIUN',
        subPrefix: 'SELAMA ',
        subHighlight: '10 HARI',
        subSuffix: '?',
        accentColor: '#38bdf8',
        durationInFrames: 145,
      },
      dossierCards: [
        {
          sceneId: 'ADEGAN_057',
          theme: 'dark-amber',
          topBadge: 'HARI KE-4',
          title: 'UPDATE STOK',
          bullets: [
            { icon: '💧', text: 'Sisa air bersih: 36 liter' },
            { icon: '🍪', text: '12 biskuit & 8 kopi kaleng' },
            { icon: '⚠️', text: 'Air banjir tercemar bakteri' },
          ],
          bottomPill: 'DILARANG SENTUH AIR BANJIR',
        },
        {
          // Mencoba menempel dossierCard ke adegan VIDEO -> wajib diabaikan agar video tetap penuh
          sceneId: 'ADEGAN_001',
          theme: 'storm-cyan',
          topBadge: 'SHOULD IGNORE',
          title: 'VIDEO SCENE',
          bullets: [{ icon: '🎬', text: 'Video' }],
          bottomPill: 'IGNORE',
        },
      ],
    };

    const manifest = buildStoryboardManifest({
      rawStoryboard: createMockRaw(),
      rawWords: [{ word: 'Tes', start: 0, end: 0.4 }],
      availableFiles: new Set(['COVER.jpg', 'ADEGAN_01.jpg', 'ADEGAN_001.mp4', 'ADEGAN_57.jpg']),
      videoDurationsSec: new Map([['ADEGAN_001.mp4', 10.0]]),
      audioFileName: 'voice.wav',
      audioDurationSec: 9.0,
      fps: 30,
      effectsConfig,
    });

    assert.equal(manifest.heroHook?.style, 'cinematic-3tier');
    assert.equal(manifest.heroHook?.subHighlight, '10 HARI');
    // Overlay lama pada COVER otomatis dimatikan agar tidak bertumpuk dengan HeroHookTitle
    assert.equal(manifest.scenes[0].overlay, null);
    // Adegan VIDEO tidak boleh tertimpa dossierCard
    assert.equal(manifest.scenes[1].dossierCard, null);
    // Adegan IMAGE target mendapatkan dossierCard
    assert.equal(manifest.scenes[2].dossierCard?.title, 'UPDATE STOK');
    assert.equal(manifest.stats.dossierCardCount, 1);
  });
});
