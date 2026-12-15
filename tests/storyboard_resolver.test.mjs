import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveSceneMedia,
  calculateVideoPlaybackRate,
  parseOverlayText,
  detectCoverOffsetSeconds,
  offsetWhisperWords,
  buildStoryboardManifest,
  resolveSceneVideoAudioVolume,
  selectStoryboardJsonFile,
} from '../src/utils/storyboardResolver.ts';

describe('Storyboard Hybrid Media Resolver & Sync Test Suite (TDD Isolation)', () => {
  it('Prioritas mutlak Video-over-Image: jika ada .jpg dan .mp4 di 1 adegan, wajib pilih .mp4 saja', () => {
    const availableFiles = new Set(['ADEGAN_01.jpg', 'ADEGAN_001.mp4']);
    const result = resolveSceneMedia(
      {
        id: 'ADEGAN_001',
        image: 'ADEGAN_01.jpg',
        video_file: 'ADEGAN_001.mp4',
        asset_file: 'ADEGAN_01.jpg',
        start: 1.0,
        end: 4.87,
      },
      availableFiles,
      'storyboard'
    );

    assert.equal(result.mediaType, 'video');
    assert.equal(result.assetPath, 'storyboard/ADEGAN_001.mp4');
  });

  it('Fallback pola nama: mendeteksi ADEGAN_006.mp4 meski video_file kosong di JSON dan hanya ADEGAN_06.jpg yang disebut', () => {
    const availableFiles = new Set(['ADEGAN_06.jpg', 'ADEGAN_006.mp4']);
    const result = resolveSceneMedia(
      {
        id: 'ADEGAN_006',
        image: 'ADEGAN_06.jpg',
        video_file: null,
        asset_file: 'ADEGAN_06.jpg',
        start: 25.18,
        end: 31.81,
      },
      availableFiles,
      'storyboard'
    );

    assert.equal(result.mediaType, 'video');
    assert.equal(result.assetPath, 'storyboard/ADEGAN_006.mp4');
  });

  it('Memilih image (.jpg) jika tidak ada berkas video (.mp4) pada adegan tersebut', () => {
    const availableFiles = new Set(['ADEGAN_02.jpg']);
    const result = resolveSceneMedia(
      {
        id: 'ADEGAN_002',
        image: 'ADEGAN_02.jpg',
        video_file: null,
        asset_file: 'ADEGAN_02.jpg',
        start: 4.87,
        end: 9.32,
      },
      availableFiles,
      'storyboard'
    );

    assert.equal(result.mediaType, 'image');
    assert.equal(result.assetPath, 'storyboard/ADEGAN_02.jpg');
  });

  it('playbackRate = 1.0 saat durasi fisik MP4 (10.006s) >= durasi adegan (7.41s), dan slow-mo adaptif saat MP4 lebih pendek', () => {
    // Kasus aktual proyek: MP4 10.006s untuk adegan 7.41s -> normal 1.0x
    assert.equal(calculateVideoPlaybackRate(10.006, 7.41), 1.0);
    // Kasus adegan pendek: MP4 10.006s untuk adegan 2.15s -> normal 1.0x
    assert.equal(calculateVideoPlaybackRate(10.006, 2.15), 1.0);
    // Safety fallback: MP4 5.0s untuk adegan 7.41s -> adaptif ~0.675x
    const adaptive = calculateVideoPlaybackRate(5.0, 7.41);
    assert.ok(adaptive > 0.67 && adaptive < 0.68, `Expected ~0.675, got ${adaptive}`);
  });

  it('parseOverlayText mem-parse prefix OVERLAY: dan mengabaikan TEKS_GAMBAR:', () => {
    const overlay1 = parseOverlayText('OVERLAY: HARI NOL - TENGAH MALAM (tengah atas, 2.5s)');
    assert.deepEqual(overlay1, {
      text: 'HARI NOL - TENGAH MALAM',
      position: 'top-center',
      durationSec: 2.5,
    });

    const overlay2 = parseOverlayText('OVERLAY: 10 HARI TERJEBAK DI BAWAH TANAH (tengah atas)');
    assert.deepEqual(overlay2, {
      text: '10 HARI TERJEBAK DI BAWAH TANAH',
      position: 'top-center',
      durationSec: null,
    });

    assert.equal(parseOverlayText('TEKS_GAMBAR: DITO (papan nama)'), null);
    assert.equal(parseOverlayText(null), null);
  });

  it('Mendeteksi Cover Offset +1.0s dan menggeser seluruh kata Whisper secara presisi @ 30 FPS', () => {
    const mockRaw = {
      title: 'Test Storyboard',
      aspect_ratio: '16:9',
      scenes: [
        { id: 'COVER', is_cover: true, image: 'COVER.jpg', asset_file: 'COVER.jpg', start: 0.0, end: 1.0, text_overlay: 'OVERLAY: JUDUL (tengah atas)' },
        { id: 'ADEGAN_001', is_cover: false, image: 'ADEGAN_01.jpg', video_file: 'ADEGAN_001.mp4', start: 1.0, end: 4.87, narrative: 'Kamu hanya ingin...' },
        { id: 'ADEGAN_002', is_cover: false, image: 'ADEGAN_02.jpg', start: 4.87, end: 9.32, narrative: 'Tapi rel...' },
      ],
    };

    const offsetSec = detectCoverOffsetSeconds(mockRaw.scenes, 8.32);
    assert.equal(offsetSec, 1.0);

    const words = offsetWhisperWords(
      [
        { word: 'Kamu', start: 0.0, end: 0.36 },
        { word: 'hanya', start: 0.36, end: 0.7 },
      ],
      offsetSec,
      30
    );
    assert.equal(words[0].start, 1.0);
    assert.equal(words[0].startFrame, 30);
    assert.equal(words[1].end, 1.7);
    assert.equal(words[1].endFrame, 51);

    const manifest = buildStoryboardManifest({
      rawStoryboard: mockRaw,
      rawWords: [{ word: 'Kamu', start: 0.0, end: 0.36 }],
      availableFiles: new Set(['COVER.jpg', 'ADEGAN_01.jpg', 'ADEGAN_001.mp4', 'ADEGAN_02.jpg']),
      videoDurationsSec: new Map([['ADEGAN_001.mp4', 10.006]]),
      audioFileName: 'voiceover.wav',
      audioDurationSec: 8.32,
      fps: 30,
      assetPrefix: 'storyboard',
    });

    assert.equal(manifest.coverOffsetSeconds, 1.0);
    assert.equal(manifest.coverOffsetFrames, 30);
    assert.equal(manifest.stats.videoScenes, 1);
    assert.equal(manifest.stats.imageScenes, 2);
    assert.equal(manifest.scenes[1].mediaType, 'video');
    assert.equal(manifest.scenes[1].playbackRate, 1.0);
    assert.equal(manifest.scenes[1].startFrame, 30);
    assert.equal(manifest.scenes[2].startFrame, manifest.scenes[1].endFrame);
    assert.equal(typeof manifest.scenes[2].cameraPreset, 'string');
  });

  it('parseOverlayText mendukung format pipa "OVERLAY | \'TEKS\' (posisi, muncul 2.0s)" dan mengabaikan TEKS_GAMBAR |', () => {
    const parsed = parseOverlayText("OVERLAY | '30 HARI TANPA LISTRIK' (tengah-atas, muncul 2.0s)");
    assert.deepEqual(parsed, {
      text: '30 HARI TANPA LISTRIK',
      position: 'top-center',
      durationSec: 2.0,
    });
    assert.equal(parseOverlayText("TEKS_GAMBAR | 'PULSA' pada papan kecil"), null);
  });

  it('Menyelaraskan start/end otomatis dari Whisper & duration saat JSON tidak memiliki start/end', () => {
    const mockRaw = {
      title: 'Mati Listrik 30 Hari',
      aspect_ratio: '16:9',
      scenes: [
        { id: 'COVER', is_cover: true, image: 'COVER.jpg', duration: 4 },
        { id: 'ADEGAN_001', is_cover: false, image: 'ADEGAN_01.jpg', video_file: 'ADEGAN_001.mp4', duration: 5, narrative: 'Bagaimana jika listrik padam total?' },
        { id: 'ADEGAN_002', is_cover: false, image: 'ADEGAN_02.jpg', duration: 5, narrative: 'Bukan pemadaman bergilir dua jam.' },
      ],
    };
    const mockWords = [
      { word: 'Bagaimana', start: 0.0, end: 0.4 },
      { word: 'jika', start: 0.4, end: 0.7 },
      { word: 'listrik', start: 0.7, end: 1.2 },
      { word: 'padam', start: 1.2, end: 1.6 },
      { word: 'total?', start: 1.6, end: 2.1 },
      { word: 'Bukan', start: 4.5, end: 4.9 },
      { word: 'pemadaman', start: 4.9, end: 5.5 },
      { word: 'bergilir', start: 5.5, end: 6.1 },
      { word: '2', start: 6.1, end: 6.4 },
      { word: 'jam.', start: 6.4, end: 7.0 },
    ];

    const manifest = buildStoryboardManifest({
      rawStoryboard: mockRaw,
      rawWords: mockWords,
      availableFiles: new Set(['COVER.jpg', 'ADEGAN_01.jpg', 'ADEGAN_001.mp4', 'ADEGAN_02.jpg']),
      videoDurationsSec: new Map([['ADEGAN_001.mp4', 10.01]]),
      audioFileName: 'voiceover.wav',
      audioDurationSec: 10.0,
      fps: 30,
      assetPrefix: 'storyboard',
    });

    assert.equal(manifest.coverOffsetSeconds, 4.0);
    assert.equal(manifest.totalDuration, 14.0);
    assert.equal(manifest.totalFrames, 420);
    assert.equal(manifest.scenes[1].start, 4.0);
    assert.equal(manifest.scenes[2].start, 8.5);
    assert.equal(manifest.scenes[2].end, 14.0);
    assert.equal(manifest.scenes[2].startFrame, manifest.scenes[1].endFrame);
  });

  it('resolveSceneMedia fallback ke pola nama gambar (COVER.jpg / ADEGAN_04.jpg) saat scene.image & asset_file kosong', () => {
    const availableFiles = new Set(['COVER.jpg', 'ADEGAN_04.jpg']);
    const coverRes = resolveSceneMedia({ id: 'COVER', is_cover: true }, availableFiles, 'storyboard');
    assert.equal(coverRes.mediaType, 'image');
    assert.equal(coverRes.assetPath, 'storyboard/COVER.jpg');

    const adeganRes = resolveSceneMedia({ id: 'ADEGAN_04' }, availableFiles, 'storyboard');
    assert.equal(adeganRes.mediaType, 'image');
    assert.equal(adeganRes.assetPath, 'storyboard/ADEGAN_04.jpg');
  });

  it('detectCoverOffsetSeconds aman bila first.id undefined tanpa TypeError', () => {
    const offset = detectCoverOffsetSeconds([{ id: undefined, start: 0, end: 3 }], 10);
    assert.equal(offset, 0);
  });

  it('selectStoryboardJsonFile mengabaikan gemini_analysis_cache.json dan hanya memilih storyboard ber-scenes[].id', () => {
    const entries = [
      'gemini_analysis_cache.json',
      'gemini_caption_cache.json',
      'Satu_Keputusan_Kecil.json',
      'scene_timestamps.json',
      'scene_timestamps.meta.json',
      'sfx_timeline_manifest.json',
      'whisper_transcript.json',
    ];
    const mockFs = {
      'gemini_analysis_cache.json': { overall_mood: 'dramatic', scenes: [{ scene_index: 0, mood: 'dramatic' }] },
      'gemini_caption_cache.json': { title: 'x' },
      'Satu_Keputusan_Kecil.json': { title: 'Satu Keputusan Kecil', scenes: [{ id: 'COVER', is_cover: true }] },
    };

    const picked = selectStoryboardJsonFile(entries, (name) => mockFs[name] ?? null);
    assert.equal(picked, 'Satu_Keputusan_Kecil.json');
  });

  it('resolveSceneVideoAudioVolume mendukung default ON (0.8), switch global false, dan override per adegan video', () => {
    assert.equal(resolveSceneVideoAudioVolume('ADEGAN_01', 'video', undefined), 0.8);
    assert.equal(resolveSceneVideoAudioVolume('ADEGAN_01', 'image', { videoAudioEnabled: true }), 0);
    assert.equal(resolveSceneVideoAudioVolume('ADEGAN_01', 'video', { videoAudioEnabled: false }), 0);

    assert.equal(
      resolveSceneVideoAudioVolume('ADEGAN_01', 'video', { videoAudioEnabled: true, videoAudioVolume: 0.32 }),
      0.32
    );

    const cfgSelectiveOn = {
      videoAudioEnabled: false,
      videoAudioVolume: 0.8,
      videoAudioOverrides: [{ sceneId: 'ADEGAN_05', enabled: true, volume: 0.4 }],
    };
    assert.equal(resolveSceneVideoAudioVolume('ADEGAN_01', 'video', cfgSelectiveOn), 0);
    assert.equal(resolveSceneVideoAudioVolume('ADEGAN_05', 'video', cfgSelectiveOn), 0.4);

    const cfgSelectiveOff = {
      videoAudioEnabled: true,
      videoAudioVolume: 0.8,
      videoAudioOverrides: [{ sceneId: 'ADEGAN_09', enabled: false }],
    };
    assert.equal(resolveSceneVideoAudioVolume('ADEGAN_01', 'video', cfgSelectiveOff), 0.8);
    assert.equal(resolveSceneVideoAudioVolume('ADEGAN_09', 'video', cfgSelectiveOff), 0);
  });
});
