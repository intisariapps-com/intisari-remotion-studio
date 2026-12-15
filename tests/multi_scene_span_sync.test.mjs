import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildStoryboardManifest } from '../src/utils/storyboardResolver.ts';
import { selectAnimatedClips } from '../src/utils/animatedClipsSelector.ts';
import { findWhisperCueLocalFrame } from '../src/utils/multiSceneSpanResolver.ts';

describe('Multi-Scene Spanning Presets & Whisper Narrative Cue Sync Suite (TDD Isolation)', () => {
  it('Menggabungkan ADEGAN_012 -> ADEGAN_013, membuat spannedMedia 2 gambar, menandai absorbedBySceneId, dan menyinkronkan revealFrame ke Whisper', () => {
    const mockRaw = {
      title: 'Test Multi-Scene Span',
      aspect_ratio: '16:9',
      scenes: [
        { id: 'ADEGAN_012', is_cover: false, image: 'ADEGAN_12.jpg', start: 0, end: 5, narrative: 'Ada harga tiket konser dan video kucing.' },
        { id: 'ADEGAN_013', is_cover: false, image: 'ADEGAN_13.jpg', start: 5, end: 11, text_overlay: "OVERLAY | 'BERITA KECIL'", narrative: 'Ada tarif parkir liar dan satu berita kecil.' },
        { id: 'ADEGAN_014', is_cover: false, image: 'ADEGAN_14.jpg', start: 11, end: 16, narrative: 'Badai geomagnetik.' },
      ],
    };

    const mockWords = [
      { word: 'Ada', start: 0.2, end: 0.5 },
      { word: 'harga', start: 0.5, end: 0.9 },
      { word: 'tiket', start: 1.0, end: 1.4 },
      { word: 'konser', start: 1.4, end: 1.9 },
      { word: 'dan', start: 2.0, end: 2.3 },
      { word: 'video', start: 2.5, end: 2.9 },
      { word: 'kucing.', start: 2.9, end: 3.4 },
      { word: 'Ada', start: 5.2, end: 5.5 },
      { word: 'tarif', start: 5.8, end: 6.2 },
      { word: 'parkir', start: 6.2, end: 6.7 },
      { word: 'liar', start: 6.7, end: 7.1 },
      { word: 'dan', start: 7.5, end: 7.8 },
      { word: 'satu', start: 8.0, end: 8.4 },
      { word: 'berita', start: 8.5, end: 9.0 },
      { word: 'kecil.', start: 9.0, end: 9.6 },
    ];

    const manifest = buildStoryboardManifest({
      rawStoryboard: mockRaw,
      rawWords: mockWords,
      availableFiles: new Set(['ADEGAN_12.jpg', 'ADEGAN_13.jpg', 'ADEGAN_14.jpg']),
      videoDurationsSec: new Map(),
      audioFileName: 'vo.wav',
      audioDurationSec: 16,
      fps: 30,
      effectsConfig: {
        scenePresets: [
          {
            sceneId: 'ADEGAN_012',
            endSceneId: 'ADEGAN_013',
            presetId: 'split-feed',
            props: {
              cards: [
                { author: 'Konser', headline: 'Tiket konser', triggerKeyword: 'tiket konser' },
                { author: 'Kucing', headline: 'Video kucing', triggerKeyword: 'video kucing' },
                { author: 'Parkir', headline: 'Tarif parkir', triggerKeyword: 'tarif parkir' },
              ],
              dismissedCard: {
                author: 'Berita',
                headline: 'Badai',
                triggerKeyword: 'berita kecil',
              },
            },
          },
        ],
      },
    });

    const scene12 = manifest.scenes[0];
    const scene13 = manifest.scenes[1];

    // Durasi gabungan 0..11s (330 frames)
    assert.equal(scene12.startFrame, 0);
    assert.equal(scene12.endFrame, 330);
    assert.equal(scene12.durationInFrames, 330);
    assert.equal(scene12.spannedMedia?.length, 2);
    assert.equal(scene12.spannedMedia?.[0].assetPath, 'storyboard/ADEGAN_12.jpg');
    assert.equal(scene12.spannedMedia?.[0].startLocalFrame, 0);
    assert.equal(scene12.spannedMedia?.[0].endLocalFrame, 150);
    assert.equal(scene12.spannedMedia?.[1].assetPath, 'storyboard/ADEGAN_13.jpg');
    assert.equal(scene12.spannedMedia?.[1].startLocalFrame, 150);
    assert.equal(scene12.spannedMedia?.[1].endLocalFrame, 330);

    // ADEGAN_013 diserap oleh ADEGAN_012
    assert.equal(scene13.absorbedBySceneId, 'ADEGAN_012');

    // Reveal frame tersinkronisasi presisi ke Whisper (30 FPS) dengan lead-in -4 frame:
    // "tiket konser" @ 1.0s (f30 -> 26); "video kucing" @ 2.5s (f75 -> 71); "tarif parkir" @ 5.8s (f174 -> 170); "berita kecil" @ 8.5s (f255 -> 251)
    const cards = scene12.scenePreset?.props?.cards;
    assert.equal(cards[0].revealFrame, 26);
    assert.equal(cards[1].revealFrame, 71);
    assert.equal(cards[2].revealFrame, 170);
    assert.equal(scene12.scenePreset?.props?.dismissedCard.revealFrame, 251);

    // animatedClipsSelector tidak menduplikasi ADEGAN_013 yang sudah diserap
    const clips = selectAnimatedClips(manifest, { only: 'all-ui' });
    assert.equal(clips.length, 1);
    assert.equal(clips[0].sceneId, 'ADEGAN_012');
    assert.equal(clips[0].durationInFrames, 330);
  });

  it('Fuzzy matching mengenali "jeriken biru" pada transkrip "jerigan biru" dan normalisasi "lima puluh liter" pada "50 liter"', () => {
    const words = [
      { word: 'mengisi', start: 4.1, end: 4.5, startFrame: 123, endFrame: 135 },
      { word: 'jerigan', start: 4.67, end: 4.93, startFrame: 140, endFrame: 148 },
      { word: 'biru', start: 4.93, end: 5.2, startFrame: 148, endFrame: 156 },
      { word: 'hampir', start: 10.2, end: 10.5, startFrame: 308, endFrame: 315 },
      { word: '50', start: 10.5, end: 11.0, startFrame: 315, endFrame: 330 },
      { word: 'liter', start: 11.07, end: 11.3, startFrame: 332, endFrame: 339 },
    ];

    const fJeriken = findWhisperCueLocalFrame(words, 0, 447, 'jeriken biru', 14);
    assert.equal(fJeriken, 136); // 140 - 4 lead-in

    const fLimaPuluh = findWhisperCueLocalFrame(words, 0, 447, 'lima puluh liter', 186);
    assert.equal(fLimaPuluh, 311); // 315 - 4 lead-in
  });

  it('findWhisperCueLocalFrame mengembalikan fallback jika keyword tidak ditemukan', () => {
    const res = findWhisperCueLocalFrame(
      [{ word: 'halo', start: 1, end: 2, startFrame: 30, endFrame: 60 }],
      0,
      300,
      'kata yang tidak ada',
      90
    );
    assert.equal(res, 90);
  });
});
