import fs from 'node:fs';
import path from 'node:path';
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import { buildModalJobSpec } from '../src/utils/modalPayloadPlanner.ts';

function getArg(name) {
  const prefix = `--${name}=`;
  const found = process.argv.slice(2).find((a) => a.startsWith(prefix));
  return found ? found.slice(prefix.length) : null;
}

function hasFlag(name) {
  return process.argv.slice(2).includes(`--${name}`);
}

function parseRange(raw) {
  if (!raw) return null;
  const [s, e] = raw.split('-').map((v) => Number.parseInt(v, 10));
  if (!Number.isFinite(s) || !Number.isFinite(e)) {
    throw new Error(`frame-range tidak valid: ${raw}`);
  }
  return [s, e];
}

const LINUX_CHROMIUM_OPTIONS = {
  enableMultiProcessOnLinux: true,
  flags: {
    'no-sandbox': true,
    'disable-dev-shm-usage': true,
  },
};

async function main() {
  const mode = getArg('mode') || 'plan';
  const manifestPath = path.resolve(getArg('manifest') || 'public/data/storyboard_manifest.json');

  if (mode === 'plan') {
    if (!fs.existsSync(manifestPath)) {
      throw new Error(`Manifest tidak ditemukan: ${manifestPath}`);
    }
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
    const job = buildModalJobSpec(manifest, {
      mode: getArg('render-mode') === 'single' ? 'single' : 'distributed',
      chunks: Number.parseInt(getArg('chunks') || '12', 10),
      smoke: hasFlag('smoke'),
      frameRange: parseRange(getArg('frames')),
      showSubtitles: !hasFlag('no-subtitles'),
    });
    console.log(JSON.stringify(job));
    return;
  }

  const appRoot = process.cwd();
  const publicDir = getArg('public-dir') ? path.resolve(getArg('public-dir')) : path.resolve(appRoot, 'public');
  const bundleOutDir = path.resolve(getArg('bundle-dir') || '/tmp/remotion-bundle');
  const compositionId = 'StoryboardMovie';
  const showSubtitles = getArg('show-subtitles') !== 'false';
  const concurrencyRaw = Number.parseInt(getArg('concurrency') || '0', 10);
  const concurrencyOpt = concurrencyRaw > 0 ? { concurrency: concurrencyRaw } : {};

  if (mode === 'bundle') {
    const manifestCheck = path.join(publicDir, 'data', 'storyboard_manifest.json');
    if (!fs.existsSync(manifestCheck)) {
      throw new Error(`Manifest episode tidak ditemukan di publicDir: ${manifestCheck}`);
    }
    const expectedManifest = JSON.parse(fs.readFileSync(manifestCheck, 'utf-8'));
    fs.rmSync(bundleOutDir, { recursive: true, force: true });
    fs.mkdirSync(bundleOutDir, { recursive: true });
    await bundle({
      entryPoint: path.resolve(appRoot, 'src/index.ts'),
      outDir: bundleOutDir,
      publicDir,
      webpackOverride: (config) => config,
    });
    const comp = await selectComposition({
      serveUrl: bundleOutDir,
      id: compositionId,
      inputProps: { showSubtitles },
      chromiumOptions: LINUX_CHROMIUM_OPTIONS,
    });
    if (comp.durationInFrames !== expectedManifest.totalFrames) {
      throw new Error(
        `Bundle verification gagal: durationInFrames=${comp.durationInFrames}, expected=${expectedManifest.totalFrames}`
      );
    }
    console.log(`Bundle terverifikasi siap di: ${bundleOutDir} (${comp.durationInFrames} frames)`);
    return;
  }

  let serveUrl = bundleOutDir;
  if (!fs.existsSync(path.join(serveUrl, 'index.html'))) {
    serveUrl = await bundle({
      entryPoint: path.resolve(appRoot, 'src/index.ts'),
      publicDir,
      webpackOverride: (config) => config,
    });
  }

  const composition = await selectComposition({
    serveUrl,
    id: compositionId,
    inputProps: { showSubtitles },
    chromiumOptions: LINUX_CHROMIUM_OPTIONS,
  });

  const outPath = path.resolve(getArg('out') || '/tmp/out.mp4');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const frameRange = parseRange(getArg('frame-range'));

  if (mode === 'audio') {
    await renderMedia({
      composition,
      serveUrl,
      codec: 'wav',
      outputLocation: outPath,
      inputProps: { showSubtitles },
      ...(frameRange ? { frameRange } : {}),
      chromiumOptions: LINUX_CHROMIUM_OPTIONS,
      ...concurrencyOpt,
    });
    console.log(`Audio track siap: ${outPath}`);
    return;
  }

  if (mode === 'chunk') {
    if (!frameRange) throw new Error('--frame-range wajib diisi untuk mode=chunk');
    let loggedHalf = false;
    await renderMedia({
      composition,
      serveUrl,
      codec: 'h264',
      audioCodec: 'aac',
      audioBitrate: '256k',
      pixelFormat: 'yuv420p',
      outputLocation: outPath,
      inputProps: { showSubtitles },
      frameRange,
      chromiumOptions: LINUX_CHROMIUM_OPTIONS,
      ...concurrencyOpt,
      onProgress: ({ progress }) => {
        const pct = Math.floor(progress * 100);
        if (!loggedHalf && pct >= 50 && pct < 100) {
          loggedHalf = true;
          console.log(`⏳ Chunk [${frameRange[0]}..${frameRange[1]}]: 50%`);
        }
      },
    });
    console.log(`✅ Chunk [${frameRange[0]}..${frameRange[1]}] selesai`);
    return;
  }

  if (mode === 'single') {
    let lastPct = -10;
    await renderMedia({
      composition,
      serveUrl,
      codec: 'h264',
      audioCodec: 'aac',
      audioBitrate: '192k',
      pixelFormat: 'yuv420p',
      outputLocation: outPath,
      inputProps: { showSubtitles },
      ...(frameRange ? { frameRange } : {}),
      chromiumOptions: LINUX_CHROMIUM_OPTIONS,
      ...concurrencyOpt,
      onProgress: ({ progress }) => {
        const pct = Math.floor(progress * 100);
        if (pct >= lastPct + 10 || pct === 100) {
          lastPct = pct;
          console.log(`Single render: ${pct}%`);
        }
      },
    });
    console.log(`Render single selesai: ${outPath}`);
    return;
  }

  throw new Error(`Mode worker tidak dikenal: ${mode}`);
}

main().catch((err) => {
  console.error('❌ modal_render_worker gagal:', err);
  process.exit(1);
});
