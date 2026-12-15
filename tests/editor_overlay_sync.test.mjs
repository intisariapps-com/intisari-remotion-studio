import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildStoryboardManifest,
  parseOverlayText,
} from '../src/utils/storyboardResolver.ts';
import {
  buildEditorOverlayEntries,
  detectTeksGambarPromptGaps,
  formatEditorOverlaysSrt,
  mergeTeksGambarGapOverlays,
} from '../src/utils/editorOverlayExporter.ts';
import { selectAnimatedClips } from '../src/utils/animatedClipsSelector.ts';

describe('Editor Overlay Audio-Sync & Export Test Suite (TDD)', () => {
  it('parseOverlayText mem-parse rentang MM:SS-MM:SS (00:01-00:04 -> 3s) dan mempertahankan kutip bersih', () => {
    const o1 = parseOverlayText('OVERLAY: SALDO AMAN (tengah-atas, 00:01-00:04)');
    assert.deepEqual(o1, {
      text: 'SALDO AMAN',
      position: 'top-center',
      durationSec: 3,
    });

    const o2 = parseOverlayText('OVERLAY: "CUMA SEGINI, KOK" (tengah-atas, 00:21-00:24)');
    assert.deepEqual(o2, {
      text: 'CUMA SEGINI, KOK',
      position: 'top-center',
      durationSec: 3,
    });

    const o3 = parseOverlayText('OVERLAY: IKUTI & TULIS DI KOMENTAR (tengah-atas, 04:55-05:00)');
    assert.deepEqual(o3, {
      text: 'IKUTI & TULIS DI KOMENTAR',
      position: 'top-center',
      durationSec: 5,
    });

    // Kompatibilitas format lama tetap terjaga
    const legacy = parseOverlayText("OVERLAY | '30 HARI' (bawah, 2.5s)");
    assert.deepEqual(legacy, {
      text: '30 HARI',
      position: 'bottom-center',
      durationSec: 2.5,
    });

    // TEKS_GAMBAR tetap diabaikan oleh parseOverlayText
    assert.equal(parseOverlayText('TEKS_GAMBAR: KOPI SUSU'), null);
  });

  it('Mensinkronkan timestamp OVERLAY dengan audio aktual (Whisper + Cover Offset), bukan jam mentah JSON', () => {
    const rawStoryboard = {
      title: 'Satu Keputusan Kecil',
      aspect_ratio: '16:9',
      scenes: [
        {
          id: 'COVER',
          is_cover: true,
          duration: 4.0,
          image: 'COVER.jpg',
          text_overlay: 'OVERLAY: CUMA SEGINI, KOK? (judul thumbnail kontras)',
        },
        {
          id: 'ADEGAN_01',
          is_cover: false,
          duration: 5.0,
          image: 'ADEGAN_01.jpg',
          narrative: 'Kamu punya gaji tetap dan saldo aman.',
          text_overlay: 'OVERLAY: SALDO AMAN (tengah-atas, 00:01-00:04)',
        },
        {
          id: 'ADEGAN_02',
          is_cover: false,
          duration: 5.0,
          image: 'ADEGAN_02.jpg',
          narrative: 'Tiga tahun kemudian semuanya berubah.',
          // Catatan JSON menulis 00:05-00:08, padahal audio aktual masuk di detik 6.2 (+4.0 cover = 10.2s)
          text_overlay: 'OVERLAY: 3 TAHUN KEMUDIAN (tengah-atas, 00:05-00:08)',
        },
      ],
    };

    const rawWords = [
      { word: 'Kamu', start: 0.0, end: 0.5 },
      { word: 'punya', start: 0.5, end: 1.0 },
      { word: 'gaji', start: 1.0, end: 1.6 },
      { word: 'tetap.', start: 1.6, end: 2.2 },
      { word: 'Tiga', start: 6.2, end: 6.6 },
      { word: 'tahun', start: 6.6, end: 7.1 },
      { word: 'kemudian', start: 7.1, end: 7.8 },
      { word: 'berubah.', start: 7.8, end: 8.5 },
    ];

    const manifest = buildStoryboardManifest({
      rawStoryboard,
      rawWords,
      availableFiles: new Set(['COVER.jpg', 'ADEGAN_01.jpg', 'ADEGAN_02.jpg']),
      videoDurationsSec: new Map(),
      audioFileName: 'voiceover.wav',
      audioDurationSec: 10.0,
      fps: 30,
      effectsConfig: {
        heroHook: {
          style: 'cinematic-3tier',
          eyebrow: 'SIMULASI',
          headline: 'CUMA SEGINI, KOK?',
          subPrefix: 'TERJEBAK ',
          subHighlight: 'UTANG',
        },
        subtitlePolicy: {
          mode: 'emphasis-only',
          emphasisCallouts: [
            { sceneId: 'ADEGAN_01', icon: '💰', text: 'Saldo awal masih aman' },
          ],
        },
      },
    });

    // Semua 3 entri OVERLAY wajib tercatat di manifest.editorOverlays walau COVER punya heroHook & ADEGAN_01 punya emphasisCallout
    assert.equal(manifest.editorOverlays?.length, 3);

    const coverEntry = manifest.editorOverlays?.[0];
    assert.equal(coverEntry?.sceneId, 'COVER');
    assert.equal(coverEntry?.renderMode, 'upgraded-to-preset');
    assert.equal(coverEntry?.text, 'CUMA SEGINI, KOK?');

    const adegan2Entry = manifest.editorOverlays?.[2];
    assert.equal(adegan2Entry?.sceneId, 'ADEGAN_02');
    assert.equal(adegan2Entry?.renderMode, 'remotion-overlay');
    // Cover offset 4.0s + Whisper "Tiga" di 6.2s = 10.2s aktual (bukan 00:05 mentah JSON!)
    assert.equal(adegan2Entry?.startSec, 10.2);
    // Durasi 3s dari 00:05-00:08 dijepit aman dalam durasi adegan (10.2..14.0 -> 13.2s)
    assert.equal(adegan2Entry?.endSec, 13.2);
    assert.equal(adegan2Entry?.durationSec, 3);
  });

  it('formatEditorOverlaysSrt menghasilkan format SRT valid tersinkron audio aktual', () => {
    const entries = buildEditorOverlayEntries([
      {
        sceneId: 'ADEGAN_01',
        rawTextOverlay: 'OVERLAY: SALDO AMAN (tengah-atas, 00:01-00:04)',
        parsedOverlay: { text: 'SALDO AMAN', position: 'top-center', durationSec: 3 },
        sceneStartSec: 4.0,
        sceneEndSec: 10.2,
        fps: 30,
        renderMode: 'remotion-overlay',
      },
    ]);

    const srt = formatEditorOverlaysSrt(entries);
    assert.match(srt, /^1\r?\n00:00:04,000 --> 00:00:07,000\r?\nSALDO AMAN/);
  });

  it('detectTeksGambarPromptGaps mendeteksi TEKS_GAMBAR yang belum tertulis di image_prompt', () => {
    const warnings = detectTeksGambarPromptGaps([
      {
        id: 'ADEGAN_11',
        text_overlay: 'TEKS_GAMBAR: KOPI SUSU',
        image_prompt: 'tall clear plastic iced coffee cup with brown coffee liquid',
      },
      {
        id: 'ADEGAN_23',
        text_overlay: 'TEKS_GAMBAR: 500K VS 1JT',
        image_prompt: 'balance scale showing red weight labeled 500K and green bar labeled 1JT',
      },
    ]);

    assert.equal(warnings.length, 1);
    assert.equal(warnings[0].sceneId, 'ADEGAN_11');
    assert.equal(warnings[0].expectedText, 'KOPI SUSU');
  });

  it('selectAnimatedClips menyertakan overlayText untuk klip bahan editor', () => {
    const clips = selectAnimatedClips({
      fps: 30,
      heroHook: null,
      scenes: [
        {
          id: 'ADEGAN_02',
          index: 1,
          isCover: false,
          mediaType: 'image',
          assetPath: 'storyboard/ADEGAN_02.jpg',
          start: 10.2,
          end: 14.0,
          duration: 3.8,
          startFrame: 306,
          endFrame: 420,
          durationInFrames: 114,
          playbackRate: 1,
          actualVideoDurationSec: null,
          kenBurnsMode: 'zoom-in',
          cameraPreset: 'dramatic-zoom-in',
          overlay: { text: '3 TAHUN KEMUDIAN', position: 'top-center', durationSec: 3 },
          narrative: 'Tiga tahun kemudian.',
        },
      ],
    });

    assert.equal(clips.length, 1);
    assert.equal(clips[0].overlayText, '3 TAHUN KEMUDIAN');
  });

  it('mergeTeksGambarGapOverlays menggabungkan gap TEKS_GAMBAR ke bahan editor saat diminta', () => {
    const merged = mergeTeksGambarGapOverlays(
      [
        {
          sceneId: 'ADEGAN_01',
          rawTextOverlay: 'OVERLAY: SALDO AMAN (tengah-atas, 00:01-00:04)',
          text: 'SALDO AMAN',
          position: 'top-center',
          startSec: 4,
          endSec: 7,
          durationSec: 3,
          startFrame: 120,
          endFrame: 210,
          renderMode: 'remotion-overlay',
        },
      ],
      [
        {
          sceneId: 'ADEGAN_11',
          rawTextOverlay: 'TEKS_GAMBAR: KOPI SUSU',
          expectedText: 'KOPI SUSU',
          reason: 'Belum tertulis di image_prompt',
        },
      ],
      [{ id: 'ADEGAN_11', start: 48.5, end: 53.2 }],
      30
    );

    assert.equal(merged.length, 2);
    assert.equal(merged[1].sceneId, 'ADEGAN_11');
    assert.equal(merged[1].text, 'KOPI SUSU');
    assert.equal(merged[1].upgradedReason, 'teksGambarGapFallback');
  });
});
