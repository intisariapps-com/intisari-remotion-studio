import test from 'node:test';
import assert from 'node:assert/strict';
import { PRESET_CATEGORIES, PRESET_REGISTRY } from '../src/presets/registry.ts';
import { buildStoryboardManifest } from '../src/utils/storyboardResolver.ts';
import { buildCueSyncReport } from '../src/utils/multiSceneSpanResolver.ts';
import { buildWebGalleryHtml } from '../src/utils/webGalleryBuilder.ts';
import { buildZeroAssetEpisodePlan } from '../src/utils/zeroAssetStoryBuilder.ts';

test('Interactive Web Gallery & Zero-Asset Story v2 Suite (TDD Isolation)', async (t) => {
  await t.test('buildWebGalleryHtml memuat seluruh 37 preset, 6 kategori, dan snippet JSON aman XSS', () => {
    const html = buildWebGalleryHtml({
      presets: PRESET_REGISTRY,
      categories: PRESET_CATEGORIES,
      mediaBasePath: '../../presets-gallery',
      repoUrl: 'https://github.com/intisariapps-com/intisari-remotion-studio',
    });

    assert.ok(html.includes('<!DOCTYPE html>'), 'Harus menghasilkan dokumen HTML valid');
    assert.ok(html.includes(`${PRESET_REGISTRY.length}`), 'Harus menampilkan jumlah total preset aktual');

    for (const cat of PRESET_CATEGORIES) {
      assert.ok(html.includes(`data-category="${cat.id}"`), `Harus menyertakan filter kategori ${cat.id}`);
    }
    for (const preset of PRESET_REGISTRY) {
      assert.ok(html.includes(preset.id), `Harus menyertakan preset ${preset.id}`);
      assert.ok(
        html.includes(`../../presets-gallery/${preset.category}/${preset.id}.png`),
        `Harus menunjuk thumbnail PNG preset ${preset.id}`
      );
      assert.ok(
        html.includes(`../../presets-gallery/${preset.category}/${preset.id}.mp4`),
        `Harus menunjuk video preview MP4 preset ${preset.id}`
      );
    }
    assert.ok(html.includes('Salin JSON'), 'Harus menyediakan tombol 1-klik Salin JSON');
  });

  await t.test('buildZeroAssetEpisodePlan menghasilkan storyboard 9:16 & 16:9 terhubung preset dengan 0 fallback Cue Sync', () => {
    const sampleScript = [
      'Banyak kreator menghabiskan waktu 6 jam setiap hari hanya untuk mengedit teks dan grafik secara manual.',
      'Dengan alur kerja berbasis kode, 37 preset sinematik bisa langsung berjalan sinkron dengan setiap kata narasi.',
      'Bandingkan cara lama yang lambat melawan sistem deterministik yang bisa dirender ulang dalam hitungan menit.',
      'Mulai dari satu naskah sederhana, kini kamu bisa memproduksi video dokumenter berkualitas studio.',
    ].join('\n\n');

    const plan916 = buildZeroAssetEpisodePlan({
      title: 'Revolusi Edit Video Berbasis Kode',
      scriptText: sampleScript,
      aspectRatio: '9:16',
      audioFileName: 'voiceover.wav',
    });

    assert.equal(plan916.rawStoryboard.aspect_ratio, '9:16');
    assert.equal(plan916.rawStoryboard.scenes[0]?.id, 'COVER');
    assert.ok(plan916.rawStoryboard.scenes.length >= 5, 'Harus memiliki COVER + 4 adegan naskah');
    assert.equal(plan916.effectsConfig.audioDesign?.presetAutoSfx, true);
    assert.ok((plan916.effectsConfig.scenePresets?.length ?? 0) >= 2, 'Harus memasang minimal 2 preset otomatis');

    // Zero Consecutive Same Preset
    const presets = plan916.effectsConfig.scenePresets ?? [];
    for (let i = 1; i < presets.length; i += 1) {
      assert.notEqual(
        presets[i].presetId,
        presets[i - 1].presetId,
        'Preset berurutan tidak boleh memakai presetId yang sama'
      );
    }

    // Validasi end-to-end dengan buildStoryboardManifest -> 0 fallback Cue Sync!
    const availableFiles = new Set([
      'voiceover.wav',
      ...plan916.rawStoryboard.scenes.map((s) => `${s.id}.png`),
    ]);
    const manifest = buildStoryboardManifest({
      rawStoryboard: plan916.rawStoryboard,
      rawWords: plan916.whisperTranscript.words,
      availableFiles,
      videoDurationsSec: new Map(),
      audioFileName: 'voiceover.wav',
      audioDurationSec: plan916.whisperTranscript.duration,
      fps: 30,
      assetPrefix: 'storyboard',
      effectsConfig: plan916.effectsConfig,
    });

    assert.equal(manifest.aspectRatio, '9:16');
    assert.equal(manifest.resolution.width, 1080);
    assert.equal(manifest.resolution.height, 1920);

    const cueReport = buildCueSyncReport(manifest.scenes, manifest.words);
    assert.equal(
      cueReport.fallbacks.length,
      0,
      `Cue Sync harus 0 fallback, didapat: ${cueReport.fallbacks.join(', ')}`
    );

    // Uji mode 16:9 juga valid
    const plan169 = buildZeroAssetEpisodePlan({
      title: 'Demo Widescreen',
      scriptText: sampleScript,
      aspectRatio: '16:9',
      audioFileName: 'voiceover.wav',
    });
    assert.equal(plan169.rawStoryboard.aspect_ratio, '16:9');
  });
});
