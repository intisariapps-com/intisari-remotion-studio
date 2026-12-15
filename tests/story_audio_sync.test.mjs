import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { calculateBgmVolume } from '../src/utils/audioDucking.ts';

test('Story Audio & Video Sync Test Suite (TDD)', async (t) => {
  const manifestPath = path.resolve('public/data/narration_manifest.json');
  assert.ok(fs.existsSync(manifestPath), 'Berkas narration_manifest.json harus ada');

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));

  await t.test('Verifikasi Format Resolusi Vertikal 9:16', () => {
    assert.equal(manifest.resolution.width, 1080, 'Lebar video harus 1080 px');
    assert.equal(manifest.resolution.height, 1920, 'Tinggi video harus 1920 px');
    assert.equal(manifest.ratio, '9:16', 'Rasio aspek harus 9:16');
    assert.equal(manifest.fps, 30, 'Framerate harus 30 FPS');
  });

  await t.test('Verifikasi Keberadaan Berkas Audio (Voiceover & BGM)', () => {
    const voPath = path.resolve('public', manifest.voiceoverFile);
    const bgmPath = path.resolve('public', manifest.bgmFile);

    assert.ok(fs.existsSync(voPath), `Berkas voiceover harus ada di: ${voPath}`);
    assert.ok(fs.existsSync(bgmPath), `Berkas BGM harus ada di: ${bgmPath}`);

    const voSize = fs.statSync(voPath).size;
    const bgmSize = fs.statSync(bgmPath).size;

    assert.ok(voSize > 10000, `Ukuran voiceover harus valid (>10KB), didapat: ${voSize} bytes`);
    assert.ok(bgmSize > 100000, `Ukuran BGM harus valid (>100KB), didapat: ${bgmSize} bytes`);
  });

  await t.test('Verifikasi Logika Auto-Ducking BGM Volume', () => {
    const sampleWords = [
      { word: 'Indonesia', raw: 'Indonesia', start: 0.1, end: 0.8, startFrame: 3, endFrame: 24 },
      { word: 'itu', raw: 'itu', start: 0.85, end: 1.1, startFrame: 25, endFrame: 33 },
    ];

    // Saat narator sedang berbicara di frame 10 (dalam rentang frame 3 - 24)
    const activeVol = calculateBgmVolume(10, sampleWords);
    assert.equal(activeVol, 0.12, 'Volume BGM saat suara narator aktif harus di-duck ke 0.12');

    // Saat narator sedang jeda/hening jauh di frame 80
    const pauseVol = calculateBgmVolume(80, sampleWords);
    assert.equal(pauseVol, 0.32, 'Volume BGM saat hening harus naik ke 0.32');
  });

  await t.test('Verifikasi Validitas Urutan Timestamp Kata', () => {
    assert.ok(manifest.words.length > 0, 'Harus ada kata yang terdaftar');

    for (let i = 0; i < manifest.words.length; i++) {
      const w = manifest.words[i];
      assert.ok(w.endFrame >= w.startFrame, `Kata "${w.word}" harus memiliki endFrame >= startFrame`);
      if (i > 0) {
        const prev = manifest.words[i - 1];
        assert.ok(w.start >= prev.start, `Timestamp kata "${w.word}" harus berurutan setelah "${prev.word}"`);
      }
    }
  });

  await t.test('Verifikasi Sinkronisasi 4 Adegan Babak Narasi', () => {
    assert.equal(manifest.scenes.length, 4, 'Harus tepat terdiri dari 4 adegan (4 Acts Arc)');
    
    for (const sc of manifest.scenes) {
      assert.ok(sc.durationInFrames > 0, `Scene ${sc.sceneId} harus memiliki durasi positif`);
      assert.ok(sc.words.length > 0, `Scene ${sc.sceneId} harus memiliki daftar kata`);
    }
  });
});
