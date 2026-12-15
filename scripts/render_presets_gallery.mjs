import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import path from 'node:path';
import fs from 'node:fs';
import { PRESET_CATEGORIES, PRESET_REGISTRY } from '../src/presets/registry.ts';

async function renderPresetsGallery() {
  const galleryDir = path.resolve('presets-gallery');
  fs.mkdirSync(galleryDir, { recursive: true });

  const onlyArg = process.argv.slice(2).find((a) => a.startsWith('--only='));
  const onlyIds = onlyArg
    ? new Set(onlyArg.slice('--only='.length).split(',').map((s) => s.trim()).filter(Boolean))
    : null;

  console.log('====================================================');
  console.log(
    `🎬 BATCH RENDER PUBLIC PRESETS GALLERY (${onlyIds ? `${onlyIds.size} SELECTED` : `${PRESET_REGISTRY.length} PRESETS`})`
  );
  console.log('📐 Output: 1280x720 (720p, CRF 26, 5 detik) + Thumbnail PNG');
  console.log('====================================================');

  console.log('📦 Membundel proyek Remotion sekali untuk semua preset...');
  const bundleLocation = await bundle({
    entryPoint: path.resolve('./src/index.ts'),
    webpackOverride: (config) => config,
  });

  const manifestItems = [];
  const startAll = Date.now();

  for (let i = 0; i < PRESET_REGISTRY.length; i += 1) {
    const preset = PRESET_REGISTRY[i];
    const catDir = path.join(galleryDir, preset.category);
    fs.mkdirSync(catDir, { recursive: true });
    const videoPath = path.join(catDir, `${preset.id}.mp4`);
    const thumbPath = path.join(catDir, `${preset.id}.png`);

    if (onlyIds && !onlyIds.has(preset.id) && fs.existsSync(videoPath) && fs.existsSync(thumbPath)) {
      const videoSizeKb = Math.round(fs.statSync(videoPath).size / 1024);
      const thumbSizeKb = Math.round(fs.statSync(thumbPath).size / 1024);
      manifestItems.push({
        ...preset,
        resolution: { width: 1280, height: 720 },
        fps: 30,
        videoSizeKb,
        thumbSizeKb,
      });
      continue;
    }

    const inputProps = { presetId: preset.id };

    console.log(`\n🎥 [${i + 1}/${PRESET_REGISTRY.length}] Merender "${preset.id}" (${preset.name})...`);
    const composition = await selectComposition({
      serveUrl: bundleLocation,
      id: 'PresetPreviewItem',
      inputProps,
    });

    // Render MP4 720p (scale 2/3 dari 1920x1080) dengan CRF 26 agar ringan untuk GitHub
    await renderMedia({
      composition: {
        ...composition,
        durationInFrames: preset.durationInFrames,
      },
      serveUrl: bundleLocation,
      codec: 'h264',
      crf: 26,
      pixelFormat: 'yuv420p',
      scale: 2 / 3,
      muted: true,
      outputLocation: videoPath,
      inputProps,
    });

    // Render Thumbnail PNG di frame representatif
    await renderStill({
      composition: {
        ...composition,
        durationInFrames: preset.durationInFrames,
      },
      serveUrl: bundleLocation,
      frame: preset.thumbnailFrame,
      scale: 2 / 3,
      imageFormat: 'png',
      output: thumbPath,
      inputProps,
    });

    const videoSizeKb = Math.round(fs.statSync(videoPath).size / 1024);
    const thumbSizeKb = Math.round(fs.statSync(thumbPath).size / 1024);
    console.log(`   ✅ ${preset.id}.mp4 (${videoSizeKb} KB) + ${preset.id}.png (${thumbSizeKb} KB)`);

    manifestItems.push({
      ...preset,
      resolution: { width: 1280, height: 720 },
      fps: 30,
      videoSizeKb,
      thumbSizeKb,
    });
  }

  const manifestOut = {
    generatedAt: new Date().toISOString(),
    totalPresets: manifestItems.length,
    categories: PRESET_CATEGORIES,
    resolution: '1280x720',
    fps: 30,
    presets: manifestItems,
  };

  fs.writeFileSync(
    path.join(galleryDir, 'manifest.json'),
    JSON.stringify(manifestOut, null, 2),
    'utf-8'
  );

  const totalSec = ((Date.now() - startAll) / 1000).toFixed(1);
  const totalMb = (
    manifestItems.reduce((acc, item) => acc + item.videoSizeKb + item.thumbSizeKb, 0) / 1024
  ).toFixed(2);

  console.log('\n====================================================');
  console.log(`🎉 GALERI PUBLIK SELESAI dalam ${totalSec} detik!`);
  console.log(`📁 Folder : ${galleryDir}`);
  console.log(`📊 Total  : ${manifestItems.length} MP4 + ${manifestItems.length} PNG (${totalMb} MB)`);
  console.log('====================================================');
}

renderPresetsGallery().catch((err) => {
  console.error('\n❌ Gagal merender presets gallery:', err);
  process.exit(1);
});
