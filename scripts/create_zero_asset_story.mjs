/**
 * CLI `/new-story` v2 Zero-Asset Terhubung 37 Preset (`npm run new:story-v2`).
 * Mengonversi naskah teks mentah -> folder episode StoryboardMovie siap preview di Remotion Studio
 * (latar PNG gradien/grid otomatis + audio WAV + Whisper timestamps + auto 37-preset + Built-in SFX).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { buildZeroAssetEpisodePlan } from '../src/utils/zeroAssetStoryBuilder.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

const DEFAULT_DEMO_SCRIPT = [
  'Banyak kreator menghabiskan waktu 6 jam setiap hari hanya untuk mengedit teks dan grafik secara manual.',
  'Dengan alur kerja berbasis kode, 37 preset sinematik bisa langsung berjalan sinkron dengan setiap kata narasi.',
  'Bandingkan cara lama yang lambat melawan sistem deterministik yang bisa dirender ulang dalam hitungan menit.',
  'Mulai dari satu naskah sederhana, kini kamu bisa memproduksi video dokumenter berkualitas studio.',
].join('\n\n');

function parseArgs(argv) {
  const opts = {
    title: 'Cerita Studio Zero-Asset',
    scriptFile: '',
    text: '',
    ratio: '9:16',
    outDir: '',
    offlineDemo: false,
    skipPrepare: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--title' && argv[i + 1]) opts.title = argv[++i];
    else if (a === '--script' && argv[i + 1]) opts.scriptFile = argv[++i];
    else if (a === '--text' && argv[i + 1]) opts.text = argv[++i];
    else if (a === '--ratio' && argv[i + 1]) opts.ratio = argv[++i] === '16:9' ? '16:9' : '9:16';
    else if (a === '--out' && argv[i + 1]) opts.outDir = argv[++i];
    else if (a === '--offline-demo') opts.offlineDemo = true;
    else if (a === '--skip-prepare') opts.skipPrepare = true;
  }
  return opts;
}

function generateProceduralAssets(outDir, sceneIds, width, height, durationSec) {
  const pyBin = process.platform === 'win32' ? 'python' : 'python3';
  const pyCode = `
import json, math, os, struct, sys, wave, zlib

out_dir = sys.argv[1]
scene_ids = json.loads(sys.argv[2])
w, h = int(sys.argv[3]), int(sys.argv[4])
dur = float(sys.argv[5])

palettes = [
    ((10, 18, 36), (22, 42, 74), (56, 189, 248)),
    ((18, 16, 38), (46, 30, 74), (168, 85, 247)),
    ((26, 18, 22), (58, 36, 32), (245, 158, 11)),
    ((10, 28, 30), (22, 62, 60), (34, 197, 94)),
    ((16, 22, 36), (34, 48, 72), (56, 189, 248)),
]

def write_png(path, rgb_top, rgb_bot, accent):
    raw = bytearray()
    step = 90
    for y in range(h):
        raw.append(0)
        t = y / max(1, h - 1)
        r0 = int(rgb_top[0] * (1 - t) + rgb_bot[0] * t)
        g0 = int(rgb_top[1] * (1 - t) + rgb_bot[1] * t)
        b0 = int(rgb_top[2] * (1 - t) + rgb_bot[2] * t)
        gy = (y % step == 0)
        for x in range(w):
            if gy or (x % step == 0):
                raw.extend((min(255, r0 + 12), min(255, g0 + 16), min(255, b0 + 22)))
            elif (h - 20) <= y <= (h - 14) and 64 <= x <= (w - 64):
                raw.extend(accent)
            else:
                raw.extend((r0, g0, b0))
    def chunk(tag, data):
        return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff)
    ihdr = struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)
    png = b'\\x89PNG\\r\\n\\x1a\\n' + chunk(b'IHDR', ihdr) + chunk(b'IDAT', zlib.compress(bytes(raw), 6)) + chunk(b'IEND', b'')
    with open(path, 'wb') as f:
        f.write(png)

for idx, sid in enumerate(scene_ids):
    top, bot, acc = palettes[idx % len(palettes)]
    write_png(os.path.join(out_dir, f"{sid}.png"), top, bot, acc)

sr = 22050
n = int(sr * dur)
with wave.open(os.path.join(out_dir, 'voiceover.wav'), 'wb') as wf:
    wf.setnchannels(1)
    wf.setsampwidth(2)
    wf.setframerate(sr)
    frames = bytearray()
    for i in range(n):
        t = i / sr
        env = min(1.0, t / 0.4) * min(1.0, (dur - t) / 0.5)
        s = (0.16 * math.sin(2 * math.pi * 220.0 * t) +
             0.10 * math.sin(2 * math.pi * 329.63 * t)) * env
        frames.extend(struct.pack('<h', int(max(-1.0, min(1.0, s)) * 32767)))
    wf.writeframes(bytes(frames))
`;

  const res = spawnSync(
    pyBin,
    ['-c', pyCode, outDir, JSON.stringify(sceneIds), String(width), String(height), String(durationSec)],
    { stdio: 'inherit' }
  );
  if (res.status !== 0) {
    console.error('❌ Gagal membangkitkan aset latar & audio WAV.');
    process.exit(1);
  }
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  let scriptText = opts.text;
  if (!scriptText && opts.scriptFile) {
    scriptText = fs.readFileSync(path.resolve(opts.scriptFile), 'utf-8');
  }
  if (!scriptText) {
    scriptText = DEFAULT_DEMO_SCRIPT;
  }

  const slug =
    opts.title
      .trim()
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'ZeroAsset_Story';

  const outDir = opts.outDir
    ? path.resolve(opts.outDir)
    : path.join(REPO_ROOT, 'out', 'zero-asset-stories', slug);
  fs.mkdirSync(outDir, { recursive: true });

  const plan = buildZeroAssetEpisodePlan({
    title: opts.title,
    scriptText,
    aspectRatio: opts.ratio,
    audioFileName: 'voiceover.wav',
  });

  const width = opts.ratio === '9:16' ? 720 : 1280;
  const height = opts.ratio === '9:16' ? 1280 : 720;
  const sceneIds = plan.rawStoryboard.scenes.map((s) => s.id);

  console.log('====================================================');
  console.log('✨ NEW STORY v2 — ZERO-ASSET 37-PRESET BUILDER');
  console.log('====================================================');
  console.log(`🎬 Judul  : ${opts.title}`);
  console.log(`📐 Rasio  : ${opts.ratio} | Adegan: ${sceneIds.length} | Preset: ${plan.effectsConfig.scenePresets?.length ?? 0}`);
  console.log(`📂 Output : ${outDir}`);

  generateProceduralAssets(outDir, sceneIds, width, height, plan.whisperTranscript.duration);

  fs.writeFileSync(
    path.join(outDir, 'storyboard.json'),
    `${JSON.stringify(plan.rawStoryboard, null, 2)}\n`,
    'utf-8'
  );
  fs.writeFileSync(
    path.join(outDir, 'whisper_transcript.json'),
    `${JSON.stringify(plan.whisperTranscript, null, 2)}\n`,
    'utf-8'
  );
  fs.writeFileSync(
    path.join(outDir, 'storyboard_effects.json'),
    `${JSON.stringify(plan.effectsConfig, null, 2)}\n`,
    'utf-8'
  );

  if (!opts.skipPrepare) {
    const prep = spawnSync(
      process.execPath,
      ['--experimental-strip-types', path.join(REPO_ROOT, 'scripts', 'prepare_storyboard.mjs'), '--source', outDir],
      { cwd: REPO_ROOT, stdio: 'inherit' }
    );
    if (prep.status !== 0) {
      process.exit(prep.status ?? 1);
    }
  }

  console.log('✅ Episode Zero-Asset v2 siap direview di Remotion Studio (`npm run start`).');
}

main();
