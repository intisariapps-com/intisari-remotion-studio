import fs from 'node:fs';
import path from 'node:path';
import {
  buildStoryboardManifest,
  resolveSceneMedia,
  selectStoryboardJsonFile,
} from '../src/utils/storyboardResolver.ts';
import { createBuiltinSfxIndex, parseAudioAssetsIndex } from '../src/utils/audioIndexParser.ts';
import { buildCueSyncReport } from '../src/utils/multiSceneSpanResolver.ts';
import {
  formatEditorOverlaysSrt,
  mergeTeksGambarGapOverlays,
} from '../src/utils/editorOverlayExporter.ts';
import { scaffoldEffectsFromStoryboard } from '../src/utils/overlayEffectsScaffolder.ts';
import { findPendingProposedPresets } from '../src/presets/registry.ts';

const DEFAULT_SOURCE_DIR =
  process.env.REMOTION_DEFAULT_SOURCE || path.resolve('examples', 'demo-episode');
const DEFAULT_AUDIO_LIB_DIR = process.env.REMOTION_AUDIO_LIBRARY_DIR || '';

/**
 * Membaca durasi fisik aktual berkas MP4 dari header atom `mvhd` (tanpa bergantung ffprobe).
 */
function readMp4DurationSeconds(filePath) {
  const buf = fs.readFileSync(filePath);
  const idx = buf.indexOf(Buffer.from('mvhd'));
  if (idx === -1) return null;

  const version = buf.readUInt8(idx + 4);
  if (version === 0) {
    const timescale = buf.readUInt32BE(idx + 16);
    const duration = buf.readUInt32BE(idx + 20);
    return timescale > 0 ? Number((duration / timescale).toFixed(3)) : null;
  }
  const timescale = buf.readUInt32BE(idx + 24);
  const duration = Number(buf.readBigUInt64BE(idx + 28));
  return timescale > 0 ? Number((duration / timescale).toFixed(3)) : null;
}

/**
 * Membaca durasi fisik aktual berkas WAV dari header PCM (`fmt ` & `data` chunks).
 */
function readWavDurationSeconds(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') {
    return null;
  }
  let offset = 12;
  let byteRate = 0;
  let dataSize = 0;
  while (offset + 8 <= buf.length) {
    const chunkId = buf.toString('ascii', offset, offset + 4);
    const chunkSize = buf.readUInt32LE(offset + 4);
    if (chunkId === 'fmt ') {
      const numChannels = buf.readUInt16LE(offset + 10);
      const sampleRate = buf.readUInt32LE(offset + 12);
      const bitsPerSample = buf.readUInt16LE(offset + 22);
      byteRate = numChannels * sampleRate * (bitsPerSample / 8);
    } else if (chunkId === 'data') {
      dataSize = chunkSize;
      break;
    }
    offset += 8 + chunkSize + (chunkSize % 2);
  }
  return byteRate > 0 && dataSize > 0 ? Number((dataSize / byteRate).toFixed(3)) : null;
}

function parseArg(flag, fallback) {
  const args = process.argv.slice(2);
  const idx = args.indexOf(flag);
  if (idx !== -1 && args[idx + 1]) {
    return path.resolve(args[idx + 1]);
  }
  const inline = args.find((a) => a.startsWith(`${flag}=`));
  if (inline) {
    return path.resolve(inline.slice(flag.length + 1));
  }
  return fallback;
}

function ensureJunction(linkPath, targetDir) {
  fs.mkdirSync(path.dirname(linkPath), { recursive: true });
  try {
    const stat = fs.lstatSync(linkPath);
    if (stat.isSymbolicLink()) {
      fs.unlinkSync(linkPath);
    } else {
      fs.rmSync(linkPath, { recursive: true, force: true });
    }
  } catch {
    // linkPath belum ada, lanjut buat baru
  }
  const symlinkType = process.platform === 'win32' ? 'junction' : 'dir';
  fs.symlinkSync(targetDir, linkPath, symlinkType);
}

function toSafeSlug(title) {
  return (
    (title || 'StoryboardMovie')
      .trim()
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'StoryboardMovie'
  );
}

function main() {
  const sourceDir = parseArg('--source', DEFAULT_SOURCE_DIR);
  const audioLibDir = parseArg('--audio-lib', DEFAULT_AUDIO_LIB_DIR);
  const includeTeksGambarGaps = process.argv.includes('--include-teks-gambar-gaps');
  const shouldScaffoldEffects = process.argv.includes('--scaffold-effects');
  const forceScaffold = process.argv.includes('--force-scaffold');
  if (!fs.existsSync(sourceDir)) {
    console.error(`❌ Folder sumber tidak ditemukan: ${sourceDir}`);
    process.exit(1);
  }

  const entries = fs.readdirSync(sourceDir);
  const availableFiles = new Set(entries);

  // 1. Temukan file Storyboard JSON utama tervalidasi (hindari cache Gemini, metadata, whisper, sfx)
  const storyboardJsonName = selectStoryboardJsonFile(entries, (name) =>
    JSON.parse(fs.readFileSync(path.join(sourceDir, name), 'utf-8'))
  );
  if (!storyboardJsonName) {
    console.error('❌ File Storyboard JSON utama (dengan scenes[].id valid) tidak ditemukan di folder sumber.');
    process.exit(1);
  }
  console.log(`📄 Storyboard JSON: ${storyboardJsonName}`);

  // 2. Temukan audio voiceover (.wav / .mp3)
  const audioFileName = entries.find(
    (name) => name.toLowerCase().endsWith('.wav') || name.toLowerCase().endsWith('.mp3')
  );
  if (!audioFileName) {
    console.error('❌ File audio voiceover (.wav/.mp3) tidak ditemukan di folder sumber.');
    process.exit(1);
  }

  // 3. Baca JSON storyboard sebelum memindahkan junction agar tidak memutus manifest aktif jika gagal
  const rawStoryboard = JSON.parse(
    fs.readFileSync(path.join(sourceDir, storyboardJsonName), 'utf-8')
  );

  const timestampsPath = path.join(sourceDir, 'scene_timestamps.json');
  if (fs.existsSync(timestampsPath) && Array.isArray(rawStoryboard.scenes)) {
    const timestamps = JSON.parse(fs.readFileSync(timestampsPath, 'utf-8'));
    rawStoryboard.scenes = rawStoryboard.scenes.map((scene, idx) => {
      const pair = Array.isArray(timestamps[idx]) ? timestamps[idx] : null;
      return {
        ...scene,
        start: typeof scene.start === 'number' ? scene.start : (pair ? pair[0] : 0),
        end: typeof scene.end === 'number' ? scene.end : (pair ? pair[1] : (scene.duration ?? 1)),
      };
    });
  }

  let rawWords = [];
  let whisperDuration = 0;
  const whisperPath = path.join(sourceDir, 'whisper_transcript.json');
  if (fs.existsSync(whisperPath)) {
    const whisperData = JSON.parse(fs.readFileSync(whisperPath, 'utf-8'));
    rawWords = Array.isArray(whisperData.words) ? whisperData.words : [];
    whisperDuration = typeof whisperData.duration === 'number' ? whisperData.duration : 0;
  }

  const audioFullPath = path.join(sourceDir, audioFileName);
  const actualWavDuration = audioFileName.toLowerCase().endsWith('.wav')
    ? readWavDurationSeconds(audioFullPath)
    : null;
  const audioDurationSec = actualWavDuration ?? whisperDuration;

  // Baca durasi fisik semua file .mp4 di folder sumber
  const videoDurationsSec = new Map();
  for (const name of entries) {
    if (name.toLowerCase().endsWith('.mp4')) {
      const dur = readMp4DurationSeconds(path.join(sourceDir, name));
      if (dur !== null) {
        videoDurationsSec.set(name, dur);
      }
    }
  }

  // 4b. Opsional scaffold atau baca storyboard_effects.json KHUSUS dari folder episode sumber
  let effectsConfig = null;
  const sourceEffectsPath = path.join(sourceDir, 'storyboard_effects.json');
  if (shouldScaffoldEffects && (forceScaffold || !fs.existsSync(sourceEffectsPath))) {
    const videoSceneIds = new Set();
    for (const s of rawStoryboard.scenes ?? []) {
      try {
        const media = resolveSceneMedia(s, availableFiles, 'storyboard');
        if (media.mediaType === 'video') {
          videoSceneIds.add(s.id.toUpperCase());
        }
      } catch {
        // Abaikan jika media belum lengkap saat scaffolding
      }
    }
    effectsConfig = scaffoldEffectsFromStoryboard({ rawStoryboard, videoSceneIds });
    fs.writeFileSync(sourceEffectsPath, JSON.stringify(effectsConfig, null, 2), 'utf-8');
    console.log(`🪄 Scaffold effects: ${sourceEffectsPath}`);
  } else if (fs.existsSync(sourceEffectsPath)) {
    effectsConfig = JSON.parse(fs.readFileSync(sourceEffectsPath, 'utf-8'));
    console.log(`✨ Effects preset : ${sourceEffectsPath}`);
  } else {
    console.log('ℹ️ Effects preset : Belum ada storyboard_effects.json di folder episode (pakai mode standar + OVERLAY)');
  }

  // 4c. Zero-Copy Junction Audio_Library/Source + Parse available_assets_index_*.txt
  let audioIndex = null;
  const audioSourceDir = audioLibDir ? path.join(audioLibDir, 'Source') : '';
  if (audioSourceDir && fs.existsSync(audioSourceDir)) {
    const audioJunctionPath = path.resolve('public', 'audio-library');
    ensureJunction(audioJunctionPath, audioSourceDir);
    console.log(`🔊 Audio Junction : ${audioJunctionPath} -> ${audioSourceDir}`);

    const indexFiles = fs
      .readdirSync(audioLibDir)
      .filter((n) => n.startsWith('available_assets_index_') && n.endsWith('.txt'))
      .sort()
      .reverse();
    if (indexFiles.length > 0) {
      const indexFullPath = path.join(audioLibDir, indexFiles[0]);
      audioIndex = parseAudioAssetsIndex(
        fs.readFileSync(indexFullPath, 'utf-8'),
        'audio-library'
      );
      console.log(`📑 Audio Index    : ${indexFiles[0]} (${audioIndex.size} verified IDs)`);
    }
  } else {
    const builtinSfxDir = path.resolve('public', 'sfx-builtin');
    if (fs.existsSync(path.join(builtinSfxDir, 'sfx_whoosh.wav'))) {
      audioIndex = createBuiltinSfxIndex('sfx-builtin');
      console.log(`🔊 Built-in SFX   : ${builtinSfxDir} (6 procedural WAVs aktif)`);
    }
  }

  // 5. Bangun manifest deterministik
  const manifest = buildStoryboardManifest({
    rawStoryboard,
    rawWords,
    availableFiles,
    videoDurationsSec,
    audioFileName,
    audioDurationSec,
    fps: 30,
    assetPrefix: 'storyboard',
    effectsConfig,
    audioIndex,
  });

  const outPath = path.resolve('public', 'data', 'storyboard_manifest.json');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(manifest, null, 2), 'utf-8');

  // Hubungkan folder sumber via Windows Directory Junction setelah manifest sukses dibangun
  const junctionPath = path.resolve('public', 'storyboard');
  ensureJunction(junctionPath, sourceDir);
  console.log(`🔗 Junction aktif: ${junctionPath} -> ${sourceDir}`);

  // 6. Ekspor Bahan Editor (editor_overlays.json + editor_overlays.srt tersinkron audio aktual)
  const episodeSlug = toSafeSlug(manifest.title);
  const editorOutDir = path.resolve('out', 'editor', episodeSlug);
  const gapWarnings = manifest.teksGambarWarnings ?? [];
  const exportedOverlays = includeTeksGambarGaps
    ? mergeTeksGambarGapOverlays(
        manifest.editorOverlays ?? [],
        gapWarnings,
        manifest.scenes,
        manifest.fps
      )
    : (manifest.editorOverlays ?? []);

  fs.mkdirSync(editorOutDir, { recursive: true });
  const editorJsonPath = path.join(editorOutDir, 'editor_overlays.json');
  const editorSrtPath = path.join(editorOutDir, 'editor_overlays.srt');
  fs.writeFileSync(
    editorJsonPath,
    JSON.stringify(
      {
        title: manifest.title,
        episodeSlug,
        fps: manifest.fps,
        audioDurationSec: manifest.audioDurationSec,
        coverOffsetSeconds: manifest.coverOffsetSeconds,
        totalOverlays: exportedOverlays.length,
        overlays: exportedOverlays,
        teksGambarWarnings: gapWarnings,
      },
      null,
      2
    ),
    'utf-8'
  );
  fs.writeFileSync(editorSrtPath, formatEditorOverlaysSrt(exportedOverlays), 'utf-8');

  console.log('====================================================');
  console.log(`✅ Storyboard Manifest siap: ${outPath}`);
  console.log(`🎬 Judul          : ${manifest.title}`);
  console.log(`📐 Resolusi       : ${manifest.resolution.width}x${manifest.resolution.height} (${manifest.aspectRatio}) @ ${manifest.fps} FPS`);
  console.log(`⏱️  Total Durasi   : ${manifest.totalDuration}s (${manifest.totalFrames} frames)`);
  console.log(`🔊 Audio Aktual   : ${audioFileName} (${manifest.audioDurationSec}s)`);
  console.log(`🎯 Cover Offset   : +${manifest.coverOffsetSeconds}s (+${manifest.coverOffsetFrames} frames)`);
  console.log(`🎞️  Komposisi      : ${manifest.stats.videoScenes} VIDEO (prioritas) + ${manifest.stats.imageScenes} IMAGE = ${manifest.stats.totalScenes} adegan`);
  console.log(`💬 Kata Subtitle  : ${manifest.words.length} kata | Overlay UI: ${manifest.stats.overlayCount} | Dossier Cards: ${manifest.stats.dossierCardCount ?? 0}`);
  console.log(`📝 Bahan Editor   : ${exportedOverlays.length} OVERLAY tersinkron -> ${editorOutDir}`);
  if (gapWarnings.length > 0) {
    console.log(
      `⚠️ TEKS_GAMBAR Gap: ${gapWarnings.length} adegan belum ada di image_prompt (${gapWarnings.map((w) => w.sceneId).join(', ')})`
    );
  }
  console.log(`🏷️  Hero Hook      : ${manifest.heroHook ? `${manifest.heroHook.style} ("${manifest.heroHook.headline}")` : 'OFF'}`);
  console.log(`🎵 Audio Design   : BGM=${manifest.audioDesign?.bgm ? manifest.audioDesign.bgm.id : 'OFF'} | SFX Cues=${manifest.audioDesign?.sfxCues.length ?? 0}`);
  if (manifest.stats.videoScenes > 0) {
    const activeVideoAudio = manifest.scenes.filter((s) => s.mediaType === 'video' && (s.videoAudioVolume ?? 0) > 0);
    if (activeVideoAudio.length > 0) {
      const sampleVol = activeVideoAudio[0].videoAudioVolume;
      console.log(`🔊 Audio Video    : ON (${activeVideoAudio.length}/${manifest.stats.videoScenes} video aktif, vol=${sampleVol})`);
    } else {
      console.log(`🔇 Audio Video    : MUTED (${manifest.stats.videoScenes} video) — set audioDesign.videoAudioEnabled=true untuk mengaktifkan`);
    }
  }
  const cueReport = buildCueSyncReport(manifest.scenes, manifest.words);
  if (cueReport.total > 0) {
    console.log(
      `🎯 Cue Sync Report: ${cueReport.matched}/${cueReport.total} matched (${cueReport.fallbacks.length} fallback)`
    );
    if (cueReport.fallbacks.length > 0) {
      console.log(`   ⚠️ Fallback    : ${cueReport.fallbacks.join(' | ')}`);
    }
  }
  const pendingProposed = findPendingProposedPresets(effectsConfig?.proposedNewPresets);
  if (pendingProposed.length > 0) {
    const pendingIds = pendingProposed.map((p) => p.id.trim());
    const pendingTargets = pendingProposed
      .map((p) => `${p.id.trim()}${p.targetSceneId ? ` (${p.targetSceneId})` : ''}`)
      .join(', ');
    console.log(`💡 Proposed Presets: ${pendingProposed.length} blueprint baru belum dirakit -> ${pendingTargets}`);
    console.log(`   👉 Setelah dirakit: npm run render:presets-gallery -- --only=${pendingIds.join(',')}`);
  }
  console.log('====================================================');
}

main();
