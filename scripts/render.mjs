import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import path from 'node:path';
import fs from 'node:fs';

async function startRenderPipeline() {
  const compositionId = 'MainAnimation';
  const outDir = path.resolve('out');
  const outputFile = path.join(outDir, `${compositionId}.mp4`);

  console.log('--------------------------------------------------');
  console.log('🚀 MEMULAI PIPELINE RENDERING TERPROGRAM REMOTION');
  console.log('--------------------------------------------------');

  // Pastikan direktori output tersedia
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  // 1. Bundle kode React & asset menggunakan @remotion/bundler
  console.log('📦 [1/3] Membundel komponen React via Webpack...');
  const entryPoint = path.resolve('./src/index.ts');
  const bundleLocation = await bundle({
    entryPoint,
    webpackOverride: (config) => config,
  });
  console.log(`✅ Bundle selesai dibuat di: ${bundleLocation}`);

  // Props dinamis masukan (dapat disuntikkan dari database / API luar)
  const inputProps = {
    title: 'Animasi React ke MP4',
    subtitle: 'Dirender secara deterministik & terprogram dengan Remotion',
    tag: 'REMOTION FLOW PIPELINE',
  };

  // 2. Ambil metadata komposisi yang terdaftar di Root.tsx
  console.log(`🔍 [2/3] Mengambil metadata komposisi "${compositionId}"...`);
  const composition = await selectComposition({
    serveUrl: bundleLocation,
    id: compositionId,
    inputProps,
  });

  console.log(`📐 Resolusi : ${composition.width}x${composition.height}`);
  console.log(`⏱️  Durasi   : ${composition.durationInFrames} frames (${(composition.durationInFrames / composition.fps).toFixed(1)} detik) @ ${composition.fps} FPS`);

  // 3. Render ke MP4 menggunakan headless Chromium & FFmpeg
  console.log(`🎬 [3/3] Merender frame ke MP4 (${outputFile})...`);
  const startTime = Date.now();

  await renderMedia({
    composition,
    serveUrl: bundleLocation,
    codec: 'h264',
    outputLocation: outputFile,
    inputProps,
    onProgress: ({ progress }) => {
      const percentage = Math.floor(progress * 100);
      process.stdout.write(`\r⏳ Kemajuan render: ${percentage}%`);
    },
  });

  const durationSec = ((Date.now() - startTime) / 1000).toFixed(2);
  console.log('\n--------------------------------------------------');
  console.log(`🎉 RENDERING SELESAI dalam ${durationSec} detik!`);
  console.log(`📁 Berkas tersimpan: ${outputFile}`);
  console.log('--------------------------------------------------');
}

startRenderPipeline().catch((err) => {
  console.error('\n❌ Terjadi kesalahan saat proses rendering:', err);
  process.exit(1);
});

