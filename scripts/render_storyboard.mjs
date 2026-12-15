import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { selectAnimatedClips } from '../src/utils/animatedClipsSelector.ts';
import {
  canReuseLocalChunkPlan,
  computeManifestFingerprint,
  computeSafeLocalConcurrency,
  DEFAULT_LOCAL_CHUNK_SIZE,
  planLocalSequentialChunks,
  shouldUseLocalChunks,
} from '../src/utils/localChunkPlanner.ts';

function parseArgs() {
  const args = process.argv.slice(2);
  const isSmoke = args.includes('--smoke');
  const isAnimated = args.includes('--animated');
  const onlyArg = args.find((a) => a.startsWith('--only='));
  const onlyMode = onlyArg ? onlyArg.slice('--only='.length).trim() : 'all-ui';
  const scenesArg = args.find((a) => a.startsWith('--scenes='));
  const sceneIds = scenesArg
    ? scenesArg
        .slice('--scenes='.length)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];
  const framesArg = args.find((a) => a.startsWith('--frames='));
  let frameRange = null;

  if (framesArg) {
    const [startStr, endStr] = framesArg.slice('--frames='.length).split('-');
    frameRange = [Number.parseInt(startStr, 10), Number.parseInt(endStr, 10)];
  } else if (isSmoke) {
    // 15 detik pertama @ 30 FPS (COVER + ADEGAN_001.mp4 + ADEGAN_02.jpg + ADEGAN_03.jpg + ADEGAN_04.jpg)
    frameRange = [0, 449];
  }

  const noSubtitles = args.includes('--no-subtitles');
  const noChunks = args.includes('--no-chunks');
  const isFresh = args.includes('--fresh');
  const concArg = args.find((a) => a.startsWith('--concurrency='));
  const concurrencyOverride = concArg ? Number.parseInt(concArg.slice('--concurrency='.length), 10) : null;
  const chunkSizeArg = args.find((a) => a.startsWith('--chunk-size='));
  const chunkSize = chunkSizeArg
    ? Number.parseInt(chunkSizeArg.slice('--chunk-size='.length), 10)
    : DEFAULT_LOCAL_CHUNK_SIZE;

  return {
    isSmoke,
    isAnimated: isAnimated || sceneIds.length > 0,
    onlyMode: onlyMode === 'presets' ? 'presets' : 'all-ui',
    sceneIds,
    frameRange,
    showSubtitles: !noSubtitles,
    noChunks,
    isFresh,
    concurrencyOverride,
    chunkSize: Number.isFinite(chunkSize) && chunkSize >= 300 ? chunkSize : DEFAULT_LOCAL_CHUNK_SIZE,
  };
}

function resolveFfmpegBinary() {
  const remotionDir = path.resolve('node_modules', '@remotion');
  if (fs.existsSync(remotionDir)) {
    const exeName = process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg';
    for (const entry of fs.readdirSync(remotionDir)) {
      if (entry.startsWith('compositor-')) {
        const candidate = path.join(remotionDir, entry, exeName);
        if (fs.existsSync(candidate)) {
          return candidate;
        }
      }
    }
  }
  return 'ffmpeg';
}

function toSafeSlug(title) {
  return (title || 'StoryboardMovie')
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'StoryboardMovie';
}

async function renderAnimatedClipsBatch({
  manifestData,
  episodeSlug,
  composition,
  bundleLocation,
  showSubtitles,
  onlyMode,
  sceneIds,
}) {
  const clips = selectAnimatedClips(manifestData, {
    only: onlyMode,
    sceneIds,
  });

  if (clips.length === 0) {
    console.log('⚠️ Tidak ada adegan ber-animasi/UI yang cocok dengan filter saat ini.');
    return;
  }

  const batchOutDir = path.resolve('out', 'animated', episodeSlug);
  fs.mkdirSync(batchOutDir, { recursive: true });

  const totalFramesBatch = clips.reduce((acc, c) => acc + c.durationInFrames, 0);
  const totalSecBatch = (totalFramesBatch / (manifestData.fps || 30)).toFixed(2);

  console.log(`📐 Resolusi  : ${composition.width}x${composition.height} @ ${composition.fps} FPS`);
  console.log(`🎯 Mode      : ANIMATED CLIPS ONLY (${sceneIds.length > 0 ? `scenes=${sceneIds.join(',')}` : onlyMode})`);
  console.log(`🎞️  Total Klip: ${clips.length} klip (${totalSecBatch}s / ${totalFramesBatch} frames)`);
  console.log(`📁 Folder Out: ${batchOutDir}`);
  console.log('----------------------------------------------------');

  const batchStart = Date.now();
  const renderedMeta = [];

  for (let i = 0; i < clips.length; i++) {
    const clip = clips[i];
    const clipOutPath = path.join(batchOutDir, clip.fileName);
    const clipStart = Date.now();
    process.stdout.write(
      `🎥 [${i + 1}/${clips.length}] ${clip.fileName} (${clip.durationSec}s, frames ${clip.startFrame}..${clip.endFrame})... `
    );

    await renderMedia({
      composition,
      serveUrl: bundleLocation,
      codec: 'h264',
      audioCodec: 'aac',
      audioBitrate: '192k',
      pixelFormat: 'yuv420p',
      outputLocation: clipOutPath,
      inputProps: { showSubtitles },
      frameRange: [clip.startFrame, clip.endFrame],
    });

    const elapsed = ((Date.now() - clipStart) / 1000).toFixed(1);
    const sizeMb = Number((fs.statSync(clipOutPath).size / (1024 * 1024)).toFixed(2));
    console.log(`✅ ${elapsed}s (${sizeMb} MB)`);

    renderedMeta.push({
      ...clip,
      sizeMb,
      outputPath: clipOutPath,
    });
  }

  const clipsManifestPath = path.join(batchOutDir, 'clips_manifest.json');
  fs.writeFileSync(
    clipsManifestPath,
    JSON.stringify(
      {
        title: manifestData.title,
        episodeSlug,
        mode: sceneIds.length > 0 ? 'custom-scenes' : onlyMode,
        totalClips: renderedMeta.length,
        totalFrames: totalFramesBatch,
        totalDurationSec: Number(totalSecBatch),
        clips: renderedMeta,
      },
      null,
      2
    ),
    'utf-8'
  );

  const totalElapsed = ((Date.now() - batchStart) / 1000).toFixed(2);
  console.log('====================================================');
  console.log(`🎉 RENDER KLIP ANIMASI SELESAI dalam ${totalElapsed} detik!`);
  console.log(`📁 Folder : ${batchOutDir}`);
  console.log(`📑 Index  : ${clipsManifestPath}`);
  console.log('====================================================');
}

async function renderStoryboardMovie() {
  const {
    isSmoke,
    isAnimated,
    onlyMode,
    sceneIds,
    frameRange,
    showSubtitles,
    noChunks,
    isFresh,
    concurrencyOverride,
    chunkSize,
  } = parseArgs();
  const compositionId = 'StoryboardMovie';
  const manifestPath = path.resolve('public', 'data', 'storyboard_manifest.json');

  if (!fs.existsSync(manifestPath)) {
    console.error('❌ Manifest belum ditemukan. Jalankan "npm run prepare:storyboard" terlebih dahulu.');
    process.exit(1);
  }

  const manifestRawText = fs.readFileSync(manifestPath, 'utf-8');
  const manifestData = JSON.parse(manifestRawText);
  const episodeSlug = toSafeSlug(manifestData.title);

  const modeLabel = isAnimated
    ? ' (ANIMATED CLIPS ONLY)'
    : isSmoke
      ? ' (SMOKE TEST 15 DETIK)'
      : '';

  console.log('====================================================');
  console.log(`🎬 RENDERING ${compositionId.toUpperCase()}${modeLabel}`);
  console.log('====================================================');

  console.log('📦 [1/3] Membundel proyek Remotion...');
  const bundleLocation = await bundle({
    entryPoint: path.resolve('./src/index.ts'),
    webpackOverride: (config) => config,
  });

  console.log(`🔍 [2/3] Membaca komposisi "${compositionId}"...`);
  const composition = await selectComposition({
    serveUrl: bundleLocation,
    id: compositionId,
    inputProps: { showSubtitles },
  });

  if (isAnimated) {
    await renderAnimatedClipsBatch({
      manifestData,
      episodeSlug,
      composition,
      bundleLocation,
      showSubtitles,
      onlyMode,
      sceneIds,
    });
    return;
  }

  const outDir = path.resolve('out');
  fs.mkdirSync(outDir, { recursive: true });
  const suffix = isSmoke ? '_smoke_15s' : frameRange ? `_${frameRange[0]}-${frameRange[1]}` : '';
  const outputFile = path.join(outDir, `${episodeSlug}${suffix}.mp4`);

  const totalRamGb = os.totalmem() / (1024 ** 3);
  const cpuCores = os.cpus().length;
  const concurrency = computeSafeLocalConcurrency(totalRamGb, cpuCores, concurrencyOverride);
  const useSequentialChunks = shouldUseLocalChunks(composition.durationInFrames, {
    noChunks,
    isSmoke,
    isAnimated,
    hasExplicitFrameRange: Boolean(frameRange),
  });

  const targetFrames = frameRange
    ? `${frameRange[0]}..${frameRange[1]} (${frameRange[1] - frameRange[0] + 1} frames)`
    : `0..${composition.durationInFrames - 1} (${composition.durationInFrames} frames)`;

  console.log(`📐 Resolusi   : ${composition.width}x${composition.height} @ ${composition.fps} FPS`);
  console.log(`🎞️  Rentang    : ${targetFrames}`);
  console.log(`💬 Subtitle   : ${showSubtitles ? 'ON (default)' : 'OFF'}`);
  console.log(`🧠 Concurrency: ${concurrency} tab (RAM ${totalRamGb.toFixed(1)} GB · ${cpuCores} threads)`);

  const startTime = Date.now();
  if (useSequentialChunks) {
    const chunks = planLocalSequentialChunks(composition.durationInFrames, chunkSize);
    const workDir = path.join(outDir, '_local_chunks', episodeSlug);
    const planFile = path.join(workDir, 'chunk_plan.json');
    const currentPlan = {
      manifestHash: computeManifestFingerprint(manifestRawText, showSubtitles),
      totalFrames: composition.durationInFrames,
      chunkSize,
      showSubtitles,
    };

    let savedPlan = null;
    if (!isFresh && fs.existsSync(planFile)) {
      try {
        savedPlan = JSON.parse(fs.readFileSync(planFile, 'utf-8'));
      } catch {
        savedPlan = null;
      }
    }
    if (isFresh || !canReuseLocalChunkPlan(savedPlan, currentPlan)) {
      fs.rmSync(workDir, { recursive: true, force: true });
      fs.mkdirSync(workDir, { recursive: true });
      fs.writeFileSync(planFile, JSON.stringify(currentPlan, null, 2), 'utf-8');
    } else {
      fs.mkdirSync(workDir, { recursive: true });
    }

    console.log(`🧩 Mode Hemat RAM: ${chunks.length} Sequential Chunks (${chunkSize}f/chunk, Auto-Resume aktif)`);
    console.log(`🎥 [3/3] Merender bertahap ke ${outputFile}...`);

    const chunkPaths = [];
    for (const chunk of chunks) {
      const chunkFile = path.join(workDir, chunk.fileName);
      chunkPaths.push(chunkFile);
      const label = `[${chunk.index + 1}/${chunks.length}] ${chunk.fileName} (${chunk.startFrame}..${chunk.endFrame})`;
      if (!isFresh && fs.existsSync(chunkFile) && fs.statSync(chunkFile).size > 10_000) {
        console.log(`⏭️  Skip ${label} (Auto-Resume)`);
        continue;
      }

      const cStart = Date.now();
      await renderMedia({
        composition,
        serveUrl: bundleLocation,
        codec: 'h264',
        audioCodec: 'aac',
        audioBitrate: '256k',
        pixelFormat: 'yuv420p',
        outputLocation: chunkFile,
        inputProps: { showSubtitles },
        frameRange: [chunk.startFrame, chunk.endFrame],
        concurrency,
        onProgress: ({ progress }) => {
          process.stdout.write(`\r⏳ Chunk ${label}: ${Math.floor(progress * 100)}%   `);
        },
      });
      const cSec = ((Date.now() - cStart) / 1000).toFixed(1);
      process.stdout.write(`\r✅ Chunk ${label} selesai dalam ${cSec}s (RAM di-reset)\n`);
    }

    const concatTxt = path.join(workDir, 'concat.txt');
    const concatBody = chunkPaths
      .map((p) => `file '${p.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`)
      .join('\n');
    fs.writeFileSync(concatTxt, concatBody + '\n', 'utf-8');

    console.log('🎬 Menggabungkan seluruh chunk secara lossless via FFmpeg...');
    const ffmpegBin = resolveFfmpegBinary();
    const ff = spawnSync(
      ffmpegBin,
      [
        '-hide_banner',
        '-loglevel',
        'error',
        '-y',
        '-f',
        'concat',
        '-safe',
        '0',
        '-i',
        concatTxt,
        '-c:v',
        'copy',
        '-c:a',
        'aac',
        '-b:a',
        '192k',
        '-movflags',
        '+faststart',
        outputFile,
      ],
      { stdio: 'inherit' }
    );
    if (ff.error || ff.status !== 0) {
      throw new Error(`FFmpeg concat gagal (exit ${ff.status ?? 'unknown'}): ${ff.error?.message || ''}`);
    }
    fs.rmSync(workDir, { recursive: true, force: true });
  } else {
    console.log(`🎥 [3/3] Merender ke ${outputFile}...`);
    await renderMedia({
      composition,
      serveUrl: bundleLocation,
      codec: 'h264',
      audioCodec: 'aac',
      audioBitrate: '192k',
      pixelFormat: 'yuv420p',
      outputLocation: outputFile,
      inputProps: { showSubtitles },
      concurrency,
      ...(frameRange ? { frameRange } : {}),
      onProgress: ({ progress }) => {
        process.stdout.write(`\r⏳ Kemajuan render: ${Math.floor(progress * 100)}%`);
      },
    });
  }

  const totalSec = (Date.now() - startTime) / 1000;
  const elapsedMin = Math.floor(totalSec / 60);
  const elapsedRem = Math.round(totalSec % 60);
  const elapsedHuman = elapsedMin > 0 ? `${elapsedMin}m ${String(elapsedRem).padStart(2, '0')}s (${totalSec.toFixed(1)}s)` : `${totalSec.toFixed(1)}s`;
  const sizeMb = (fs.statSync(outputFile).size / (1024 * 1024)).toFixed(2);
  console.log('\n====================================================');
  console.log(`🎉 RENDER SELESAI dalam ${elapsedHuman}!`);
  console.log(`📁 Output : ${outputFile}`);
  console.log(`📊 Ukuran : ${sizeMb} MB`);
  console.log('====================================================');
}

renderStoryboardMovie().catch((err) => {
  console.error('\n❌ Gagal merender StoryboardMovie:', err);
  process.exit(1);
});
