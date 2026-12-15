import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import path from 'node:path';
import fs from 'node:fs';

async function renderStoryVideo() {
  const compositionId = 'StoryVideo';
  const outDir = path.resolve('out');
  const outputFile = path.join(outDir, `${compositionId}_9x16.mp4`);

  console.log('====================================================');
  console.log('🎬 MEMULAI RENDERING VIDEO NARASI 9:16 DENGAN AUDIO');
  console.log('====================================================');

  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  // 1. Bundle project via Webpack
  console.log('📦 [1/3] Membundel komponen React...');
  const entryPoint = path.resolve('./src/index.ts');
  const bundleLocation = await bundle({
    entryPoint,
    webpackOverride: (config) => config,
  });
  console.log(`✅ Bundle siap di: ${bundleLocation}`);

  // 2. Pilih komposisi StoryVideo
  console.log(`🔍 [2/3] Membaca konfigurasi komposisi "${compositionId}"...`);
  const composition = await selectComposition({
    serveUrl: bundleLocation,
    id: compositionId,
  });

  console.log(`📐 Format Rasio : 9:16 Vertikal (${composition.width}x${composition.height} px)`);
  console.log(`⏱️  Durasi Video : ${composition.durationInFrames} frames (${(composition.durationInFrames / composition.fps).toFixed(2)} detik) @ ${composition.fps} FPS`);
  console.log(`🔊 Audio Stream : Aktif (Voiceover + BGM Auto-Ducking)`);

  // 3. Render ke MP4 dengan Audio AAC
  console.log(`🎥 [3/3] Merender frame & audio ke: ${outputFile}...`);
  const startTime = Date.now();

  await renderMedia({
    composition,
    serveUrl: bundleLocation,
    codec: 'h264',
    audioCodec: 'aac',
    audioBitrate: '192k',
    pixelFormat: 'yuv420p',
    outputLocation: outputFile,
    onProgress: ({ progress }) => {
      const percentage = Math.floor(progress * 100);
      process.stdout.write(`\r⏳ Kemajuan render: ${percentage}%`);
    },
  });

  const durationSec = ((Date.now() - startTime) / 1000).toFixed(2);
  console.log('\n====================================================');
  console.log(`🎉 RENDERING 9:16 SELESAI dalam ${durationSec} detik!`);
  console.log(`📁 Berkas tersimpan : ${outputFile}`);
  console.log(`📊 Ukuran berkas    : ${(fs.statSync(outputFile).size / (1024 * 1024)).toFixed(2)} MB`);
  console.log('====================================================');
}

renderStoryVideo().catch((err) => {
  console.error('\n❌ Terjadi kesalahan saat rendering:', err);
  process.exit(1);
});

